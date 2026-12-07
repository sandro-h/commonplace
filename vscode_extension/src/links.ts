import * as vscode from 'vscode'
import * as path from 'node:path'
import { CommonplaceConfig } from './config'
import { todoOrTrashSelector } from './util'

interface CommonplaceLinkDefinition {
    pattern: string;
    url: string;
}

export function activate(cfg: CommonplaceConfig) {
    vscode.languages.registerDocumentLinkProvider(
        todoOrTrashSelector,
        new CommonplaceDocumentLinkProvider(cfg)
    )
}

class CommonplaceDocumentLinkProvider implements vscode.DocumentLinkProvider {
    cfg: CommonplaceConfig

    constructor(cfg: CommonplaceConfig) {
        this.cfg = cfg
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    provideDocumentLinks(document: vscode.TextDocument, _token: vscode.CancellationToken): vscode.ProviderResult<vscode.DocumentLink[]> {
        const linkDefs = this.getLinkDefs(path.dirname(document.uri.fsPath))
        if (!linkDefs.length) {
            return
        }

        const text = document.getText()
        return linkDefs.flatMap(def => this.extractLinksForDef(def, text, document))
    }

    getLinkDefs(workspacePath: string): CommonplaceLinkDefinition[] {
        // File links via @***.txt
        // TODO: this should be taken from the parsed fileReferences or at least reuse the parse config regexp.
        const defs = [
            {
                pattern: '\\s@([-_a-zA-Z0-9]+\\.txt)',
                url: path.join(workspacePath, '$1')
            }
        ];

        // Configurable ticket links
        if (this.cfg.getTicketPattern() && this.cfg.getTicketUrl()) {
            defs.push({
                pattern: this.cfg.getTicketPattern()!,
                url: this.cfg.getTicketUrl()!
            });
        }

        return defs;
    }

    extractLinksForDef(def: CommonplaceLinkDefinition, text: string, document: vscode.TextDocument): vscode.DocumentLink[] {
        const re = new RegExp(def.pattern, 'gd')
        const links = []
        let match: RegExpExecArray | null
        while ((match = re.exec(text)) !== null) {
            const groupIndex = match.length > 1 ? 1 : 0;
            const [start, end] = match.indices![groupIndex]!;
            const uri = vscode.Uri.parse(def.url.replace('$1', text.slice(start, end)))
            const pos = document.positionAt(start)
            const link = new vscode.DocumentLink(new vscode.Range(pos, document.positionAt(end)), uri)
            links.push(link)
        }

        return links
    }
}
