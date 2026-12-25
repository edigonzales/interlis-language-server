# Anforderungen an den Language Server

| ID | Anforderung | Fachvertrag | Prüfhinweis |
|---|---|---|---|
| <a id="lsp-001"></a>`LSP-001` | Der JVM-LSP MUSS ein dünner LSP4J-Adapter um Workspace und LanguageQueries sein. | [Vertrag](lsp.md) | Keine zweite Binder-/Typprüfungsimplementierung im LSP-Modul. |
| <a id="lsp-002"></a>`LSP-002` | `initialize`, `initialized`, `shutdown`, `exit` und Dokumentlebenszyklus MÜSSEN protokollkonform funktionieren. | [Vertrag](lsp.md) | Prozess-/Protokolltest einschliesslich sauberem Shutdown. |
| <a id="lsp-003"></a>`LSP-003` | Geöffnete Dokumente MÜSSEN aus Clientinhalt analysiert werden; Dateiwatcher dürfen diesen nicht überschreiben. | [Vertrag](lsp.md) | Ungespeicherte Änderung und gleichzeitige Dateimeldung. |
| <a id="lsp-004"></a>`LSP-004` | `didChange`-Änderungen MÜSSEN sequenziell interpretiert und als atomarer SourceUpdate übernommen werden. | [Vertrag](lsp.md) | Mehrere abhängige Änderungen innerhalb einer Notification. |
| <a id="lsp-005"></a>`LSP-005` | Diagnostik MUSS aus Diagnostic-Daten entstehen; Logparsing ist verboten. | [Vertrag](lsp.md) | Gleiche Codes/Ranges in CLI-JSON, LSP und Browser. |
| <a id="lsp-006"></a>`LSP-006` | Leere aktuelle Diagnostik MUSS frühere Diagnostik ersetzen. | [Vertrag](lsp.md) | Fehler korrigieren; Client empfängt leere Liste. |
| <a id="lsp-007"></a>`LSP-007` | Navigation, Hover, Dokumentgliederung und elementare Completion MÜSSEN für den unterstützten Compilerumfang funktionieren. | [Vertrag](lsp.md) | Import, Vererbung und fehlerhafter Nachbar im Editorfixture. |
| <a id="lsp-008"></a>`LSP-008` | Das Startkommando MUSS stdio als standardisierten Transport anbieten; stdout enthält nur Protokoll. | [Vertrag](lsp.md) | Logausgaben und Stacktraces verunreinigen den Kanal nicht. |
| <a id="lsp-009"></a>`LSP-009` | Globale Compile-Locks und Manipulation bestehender EhiLogger-Listener DÜRFEN nicht Teil der neuen Integration sein. | [Vertrag](lsp.md) | Architekturprüfung und parallele unabhängige Serverinstanzen. |
| <a id="lsp-010"></a>`LSP-010` | Capabilities DÜRFEN nur für tatsächlich implementierte und geprüfte Funktionen angekündigt werden. | [Vertrag](lsp.md) | Capability-Snapshot je Phase. |
| <a id="lsp-011"></a>`LSP-011` | Request-Abbruch MUSS in den Compiler weitergeleitet oder durch dokumentierten Worker-Abbruch umgesetzt werden. | [Vertrag](lsp.md) | Abbruchantwort und anschliessend funktionsfähige Sitzung. |
| <a id="lsp-012"></a>`LSP-012` | Workspace-weite Referenzsuche und Rename MÜSSEN Vollständigkeit und Revisionskonsistenz prüfen. | [Vertrag](lsp.md) | Mehrdatei-Rename, Kollision, fehlende Quelle, Stale-Ergebnis. |
| <a id="lsp-013"></a>`LSP-013` | Semantic Tokens, Folding und Formatierung SOLLEN dieselbe Syntax-/Semantikbasis nutzen. | [Vertrag](lsp.md) | Keine Regex-Nachimplementierung semantischer Namensauflösung. |
| <a id="lsp-014"></a>`LSP-014` | Eine Diagrammabfrage MUSS denselben Snapshot wie ihre Navigation verwenden. | [Vertrag](lsp.md) | Modelländerung während Layout; alte Quellverweise abgelehnt. |
| <a id="lsp-015"></a>`LSP-015` | Repositoryänderungen MÜSSEN die bereits geöffnete abhängige Dokumentanalyse aktualisieren. | [Vertrag](lsp.md) | Importdatei extern aktualisiert, keine Clienttextänderung. |
| <a id="lsp-016"></a>`LSP-016` | Transport-, Compiler- und internes Fehlerverhalten MÜSSEN auseinandergehalten werden. | [Vertrag](lsp.md) | Ungültiges JSON-RPC, ungültiges INTERLIS und interner Fehler erhalten verschiedene Antworten. |
