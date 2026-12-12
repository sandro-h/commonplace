import { format } from 'date-fns'
import { ExistingLineIterator, StringLineIterator } from './LineIterator'
import { createParseConfig, DeleteEdit, Edit, EditType, EOF_OFFSET, InsertEdit, Line, Moment, ParseConfig, WorkState } from './models'
import { parseMomentsLines } from './parse'
import { getBottomLine, listFromIterator } from './util'

const isDone = (m: Moment) => m.workState === WorkState.DONE;

export function cleanDoneMoments(content: string, parseConfig?: ParseConfig): Edit[] {
    return moveMomentsToBottom(content, isDone, parseConfig)
}

export function trashDoneMoments(content: string, parseConfig?: ParseConfig, fixedTime?: Date | null): [Edit[], Edit[]] {
    const [todoEdits, trashEdits] = moveMomentsToNewFile(content, isDone, parseConfig);

    const trashTime = fixedTime || new Date()
    const trashHeader = `\
------------------
  Trash from ${format(trashTime, 'dd.MM.yyyy HH:mm:ss')}
------------------
`
    trashEdits.unshift({ type: EditType.INSERT, offset: EOF_OFFSET, content: trashHeader } as InsertEdit)

    return [todoEdits, trashEdits]
}

export function moveToFileReference(content: string, lineNum: number, fileRefName: string, parseConfig?: ParseConfig): [Edit[], Edit[]] {
    const lines = listFromIterator(StringLineIterator(content))
    const todos = parseMomentsLines(new ExistingLineIterator(lines), parseConfig || createParseConfig())
    const moment = todos.moments.find(m => m.docPos.lineNum === lineNum)
    const momentLine = lines[lineNum]

    if (!moment) {
        return [[], []]
    }

    if (moment.docPos.lineNum == lines.length - 1) {
        // has no subcontent -> nothing to insert or delete
        return [[], []]
    }

    if (moment.fileReferences.length > 0) {
        // already has a file ref
        return [[], []]
    }

    const [insertEdit, deleteEdit] = moveToBottom(moment, content, lines);
    // Modify edits to only take the subcontent
    insertEdit.content = insertEdit.content.slice(momentLine.originalLineLength)
    deleteEdit.startOffset += momentLine.originalLineLength

    // Remove one indent from the sub content
    insertEdit.content = dedent(insertEdit.content)

    // Add an edit to insert the file ref name
    // Hacky: we don't have a precise way to get the location of the moment name, after state and before priority and dates.
    const momentNameEndInLine = momentLine.content.indexOf(moment.name) + moment.name.length
    const fileRefNameEdit = { type: EditType.INSERT, offset: momentLine.offset + momentNameEndInLine, content: ` @${fileRefName}` }

    // Insert fileRefNameEdit after deletes so the offsets don't change
    return [[deleteEdit, fileRefNameEdit], [insertEdit]]
}

function moveMomentsToNewFile(content: string, predicate: (m: Moment) => boolean, parseConfig?: ParseConfig): [Edit[], Edit[]] {
    const edits = moveMomentsToBottom(content, predicate, parseConfig);
    const originalFileEdits = edits.filter(e => e.type === EditType.DELETE)
    const newFileEdits = edits.filter(e => e.type === EditType.INSERT)
    newFileEdits.forEach(e => (e as InsertEdit).offset = EOF_OFFSET)
    return [originalFileEdits, newFileEdits]
}

function moveMomentsToBottom(content: string, predicate: (m: Moment) => boolean, parseConfig?: ParseConfig): Edit[] {
    const lines = listFromIterator(StringLineIterator(content))
    const todos = parseMomentsLines(new ExistingLineIterator(lines), parseConfig || createParseConfig())
    const matchingTopMoments = todos.moments.filter(predicate)
    return matchingTopMoments.flatMap(mom => moveToBottom(mom, content, lines))
}

function moveToBottom(mom: Moment, content: string, lines: Line[]): [InsertEdit, DeleteEdit] {
    // Find bottom line of the moment, including trailing empty lines
    let bottom = getBottomLine(mom)
    let bottomWithTrailingLines = bottom
    while (bottomWithTrailingLines + 1 < lines.length && lines[bottomWithTrailingLines + 1].content === '') {
        bottomWithTrailingLines++
    }
    if (bottomWithTrailingLines > bottom) {
        // Include one empty line
        bottom += 1
    }

    const topOffset = mom.docPos.offset
    const bottomOffset = endOffset(lines[bottom]);
    const bottomWithTrailingLinesOffset = endOffset(lines[bottomWithTrailingLines]);
    const momentContent = content.slice(topOffset, bottomOffset)

    return [
        { type: EditType.INSERT, offset: EOF_OFFSET, content: momentContent } as InsertEdit,
        { type: EditType.DELETE, startOffset: topOffset, endOffset: bottomWithTrailingLinesOffset } as DeleteEdit
    ]
}

function endOffset(line: Line) {
    return line.offset + line.originalLineLength
}

function dedent(content: string): string {
    let shortestIndent = ''
    // [^\s] to only take into account non-empty lines
    for (const m of content.matchAll(/(^|\r?\n)(\s+)[^\s]/g)) {
        if (!shortestIndent || m[2].length < shortestIndent.length) {
            shortestIndent = m[2]
        }
    }
    const indentToRemove = new RegExp('(^|\r?\n)' + shortestIndent, 'g')
    return content.replace(indentToRemove, '$1')
}
