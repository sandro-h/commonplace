import * as vscode from 'vscode'
import { cleanTodos, trashTodos, moveMomentToFileReference } from './libfacade'
import { showSearchPick } from './search'

const INDENT_PATTERN = /(^|\r?\n)(\s+)/
const log = vscode.window.createOutputChannel('commonplace.commands')

async function handleClean() {
    try {
        if (vscode.window.activeTextEditor) {
            await cleanTodos(vscode.window.activeTextEditor.document)
            vscode.window.showInformationMessage('Cleaned done todos!')
        }
    }
    catch (err) {
        logError(err);
        vscode.window.showErrorMessage(`Failed to clean done todos: ${err}`)
    }
}

async function handleTrash() {
    try {
        if (vscode.window.activeTextEditor) {
            await trashTodos(vscode.window.activeTextEditor.document)
            vscode.window.showInformationMessage('Trashed done todos!')
        }
    }
    catch (err) {
        logError(err);
        vscode.window.showErrorMessage(`Failed to trash done todos: ${err}`)
    }
}

async function handleMoveToFileReference() {
    try {
        if (vscode.window.activeTextEditor) {
            const fileRefUri = await moveMomentToFileReference(vscode.window.activeTextEditor.document)

            if (fileRefUri) {
                await vscode.window.showTextDocument(fileRefUri)
            }
        }
    }
    catch (err) {
        logError(err);
        vscode.window.showErrorMessage(`Failed to move to file reference: ${err}`)
    }
}

async function handleCopyWithoutIndent() {
    try {
        const editor = vscode.window.activeTextEditor
        if (!editor || !editor.selections) {
            return
        }

        let selectedText = editor.document.getText(editor.selections[0])
        const m = selectedText.match(INDENT_PATTERN)
        if (m) {
            const indent = new RegExp('(^|\r?\n)' + m[2], 'g')
            selectedText = selectedText.replace(indent, '$1')
        }

        vscode.env.clipboard.writeText(selectedText)
    }
    catch (err) {
        vscode.window.showErrorMessage(`Failed to copy without indentation: ${err}`)
    }
}

function logError(error: unknown) {
    log.appendLine(String(error))
    if (error instanceof Error) {
        log.appendLine(String(error.stack))
    }
}

export function activate(context: vscode.ExtensionContext) {
    context.subscriptions.push(vscode.commands.registerCommand('commonplace.clean', handleClean))
    context.subscriptions.push(vscode.commands.registerCommand('commonplace.trash', handleTrash))
    context.subscriptions.push(vscode.commands.registerCommand('commonplace.copy', handleCopyWithoutIndent))
    context.subscriptions.push(vscode.commands.registerCommand('commonplace.search', showSearchPick))
    context.subscriptions.push(vscode.commands.registerCommand('commonplace.moveToFileReference', handleMoveToFileReference))
}
