import * as vscode from 'vscode'
import { requestFold } from './libfacade'
import { todoOrTrashSelector } from './util'

export function activate() {
    vscode.languages.registerFoldingRangeProvider(
        todoOrTrashSelector,
        new CommonplaceFoldingRangeProvider()
    )
}

class CommonplaceFoldingRangeProvider implements vscode.FoldingRangeProvider {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async provideFoldingRanges(document: vscode.TextDocument, _context: vscode.FoldingContext, _token: vscode.CancellationToken): Promise<vscode.FoldingRange[] | null | undefined> {
        try {
            const foldLines = await requestFold(document, false)
            return foldLines.map(fold => new vscode.FoldingRange(fold[0], fold[1], vscode.FoldingRangeKind.Region))
        }
        catch {
            return null
        }
    }
}
