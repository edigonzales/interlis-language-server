# Architektur

`guru.interlis.lsp` ist der JVM-Adapter zwischen LSP4J und der öffentlichen [Compiler- und Workspace-API](https://github.com/edigonzales/interlis-compiler). Der Import stammt aus [88c5f15](https://github.com/edigonzales/interlis-compiler/commit/88c5f15eae76416f02c3bbed8cf46cb2cba97c3f). Der erste lokale Commit nennt die ursprünglichen Pfade.

`Main` startet einen Prozess je Client. `InterlisTextDocumentService` verwaltet offene Dokumente, `InterlisWorkspaceService` die Projektquellen. `AnalysisScheduler` bündelt Änderungen. Veraltete Analysen dürfen weder Diagnosen überschreiben noch Navigation auf einen neuen Dokumentstand übertragen. `RepositoryHostCoordinator` übernimmt den Zugriff auf Modellrepositorien.

Der Compiler besitzt Sprachsemantik, Workspace und Diagrammprojektion einschliesslich ihrer Schemas. Der Server ergänzt das Editorprotokoll und liefert die Verträge im selben ZIP aus. Die [Extension](https://github.com/edigonzales/interlis-vscode) besitzt Rendering, Layout, Navigation in der Oberfläche und Bildexport.
