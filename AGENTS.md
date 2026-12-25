# Arbeitsregeln für interlis-language-server

- Prüfe Branch, Index und Arbeitsbaum. Erhalte fremde Änderungen. Lies [Architektur](docs/architecture.md) und [Protokoll](docs/contracts/lsp.md).
- Halte Compilersemantik, Workspace und Diagrammprojektion beim Compiler. LSP4J und der Repository-Host bleiben im Server. Rendering gehört dem Client.
- Unterstütze INTERLIS 2.3 und 2.4. Bewahre Revisionen, UTF-16-Positionen, Abbruch und Sitzungsisolation. Verwirf veraltete Antworten. stdout bleibt im Serverbetrieb ausschliesslich JSON-RPC vorbehalten.
- Verwende englische Java-Namen und Javadoc. Pflege Editorvertrag, Tests und Dokumentation gemeinsam. Koordiniere inkompatible Änderungen mit interlis-vscode.
- Verwende den Wrapper mit JDK 25, gezielte JUnit-Tests und bei Änderungen an Start, Protokoll oder Paket den [Pakettest](docs/development.md). Keine abgeschwächten Assertions.
- Veröffentlichungen nur mit Auftrag als Maven-Snapshot über die main-CI. Keine Releases oder Tags.
