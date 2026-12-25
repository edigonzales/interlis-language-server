# Serverprotokoll

Siehe auch den [Workspace-Vertrag](https://github.com/edigonzales/interlis-compiler/blob/main/docs/contracts/workspace-and-lsp.md) und die [Anleitung](../usage/lsp.md).

## LSP-Adapter

Der Referenzdienst verweigert vollständige Referenz-/Renamezusagen bei
unvollständiger Abdeckung oder Fehlerdiagnostik. Jeder geänderte Quellstand
braucht einen expliziten passenden Eintrag in `RenameRequest.expectedRevisions`.
Kollisionsprüfung berücksichtigt den bestehenden strikten äusseren
Typnamensraum und veröffentlichte effektive/geerbte Mitglieder. Fehlende
Revisionen ergeben einen unvollständigen Plan mit `CONTENT_MODIFIED`.
Geschlossene lokale Projektquellen werden vor der Rückgabe auf unveränderten
Bytehash, reales Pfadziel und Schreibrecht geprüft. Mit Clientunterstützung
enthält `WorkspaceEdit.documentChanges` die genaue offene Clientversion;
bei geschlossenen Quellen bleibt die LSP-Version null. Der Server schreibt
keine Rename-Dateien. Ohne diese Clientfähigkeit bleibt `changes` verfügbar.

<a id="klassen-und-methoden"></a>
### Klassen und Methoden

| Klasse | Öffentliche/adapterinterne Methoden | Zweck und wesentliche Grenze |
|---|---|---|
| `InterlisLanguageServer` | `initialize`, `initialized`, `shutdown`, `exit`, `connect` | LSP4J-Lebenszyklus und Capability-Verhandlung; keine Fachanalyse. |
| `InterlisTextDocumentService` | `didOpen`, `didChange`, `didClose`, `didSave`, `hover`, `definition`, `completion`, `documentSymbol` | Protokollobjekte in Domainrequests umwandeln. |
| `InterlisWorkspaceService` | `didChangeConfiguration`, `didChangeWatchedFiles`, spätere Workspace-Suche | Hostauflösung und Invalidierung anstossen. |
| `DocumentStore` | `open(uri,version,text)`, `change(uri,version,changes)`, `close(uri)`, `current(uri)` | Clientversion und Core-Quellrevision zuordnen; Clientinhalt besitzt Vorrang. |
| `AnalysisScheduler` | `schedule(source)`, `requestNow(query)`, `cancel(requestId)`, `close()` | Änderungen zusammenfassen, neueste Arbeit priorisieren, Revisionsstand erhalten. |
| `DiagnosticPublisher` | `publish(snapshot,documentVersions)`, `clear(uri)` | Clientfähigkeiten berücksichtigen; Full-Replacement und Stale-Prüfung. |
| `PositionMapper` | `toSourceRange`, `toLspRange`, `toOffset`, `toPosition` | URI, Revision, Zeilen und Kodierung prüfen; keine freie Positionsarithmetik in Handlern. |
| `LspErrorMapper` | `mapProtocolFailure`, `mapCancellation`, `mapInternalFailure` | Stabile Protokollfehler; keine Compilerfehler als Transportfehler ausgeben. |

Der Server verwendet Push-Diagnostik. Pull-Diagnostik darf später ergänzt werden, wenn Result-IDs, Related Documents und Invalidierung sauber implementiert sind; beide Modi dürfen nicht unkoordiniert dieselben Diagnosen doppelt erzeugen.

Der DocumentStore behandelt die LSP-Version pro geöffnetem Dokumentlebenszyklus. Bei erneutem Öffnen darf der Client eine neue Versionsfolge beginnen; die Core-SourceRevision wird dadurch nicht zurückgesetzt. Asynchron geplante Arbeiten erhalten beim Einreihen eine interne Dokumentgeneration; Ergebnisse und noch nicht angewandte Hostaktionen einer abgeschlossenen Generation dürfen den neu geöffneten Text nicht verändern. Die LSP-Notifications selbst werden in empfangener Protokollreihenfolge verarbeitet. Ein No-op-Textupdate kann die LSP-Version erhöhen, obwohl die Core-Revision unverändert bleibt.

Die [LSP-Diagnostikspezifikation](https://github.com/microsoft/language-server-protocol/blob/gh-pages/_specifications/lsp/3.17/language/publishDiagnostics.md) verlangt, dass neue Diagnostik die frühere ersetzt. Der Publisher muss deshalb auch eine leere Liste senden. Eine empfangene `didClose`-Meldung übergibt die Inhaltshoheit zurück an die Quelle der URI; sie bedeutet bei einer projektbasierten Sprache nicht automatisch, dass das Dokument aus dem Workspace verschwindet. Siehe [didClose](https://github.com/microsoft/language-server-protocol/blob/gh-pages/_specifications/lsp/3.17/textDocument/didClose.md).

<a id="scheduling-und-fehlerfälle"></a>
### Scheduling und Fehlerfälle

Das gleiche Konfigurationsobjekt kann in `initialize.initializationOptions`
übergeben werden; es wird vor der Projektaufnahme validiert und übernommen.
Discovery-Grenzen (10000 Dateien/32 Millionen UTF-16-Einheiten) ersetzen nicht
die Compilerbudgets (standardmässig 2097152 Einheiten pro Quelle und 8388608
gesamt). Eine überschrittene Projektquellgrenze ergibt einen sicheren
`RequestFailed` mit `SOURCE_LIMIT_EXCEEDED`; eine erschöpfte Analysegrenze
`RequestCancelled` mit dem ursprünglichen `CancellationReason`, insbesondere
`RESOURCE_LIMIT`. Der Zustand kann durch passende explizite Konfiguration
beziehungsweise einen neuen Initialisierungsversuch mit neuen Serverressourcen
wiederhergestellt werden; Limits werden nicht automatisch angehoben.

Abgelehnte `didOpen`-/`didChange`-Updates erhalten ihre ursprüngliche sichere
Ablehnungskennung im Betriebskanal. Der abgelehnte Clienttext wird nicht als
angenommene Quelle ausgegeben oder zusätzlich für die Wiederaufnahme gehalten.
Bis zum gültigen Vollersatz, Wiederöffnen oder Schliessen verweigert das
anfängliche sichere Profil Sprachabfragen und Compile mit `ContentModified`;
es gibt keinen stillen Erfolg auf dem vorherigen Text. Clientversionen der
abgelehnten Generation bleiben für die anschliessende Resynchronisation bekannt.
Ein interner Compilerfehler behält dieselbe `FailureId` in Antwort und
Betriebsmeldung; technische Exceptions bleiben vom RPC-Datenobjekt ausgeschlossen.

Die Dateiidentität wird auf der I/O-Seite mit realen Pfaden beziehungsweise
Dateischlüsseln bestimmt. Bekanntes logisches SourceId-Mapping bleibt erhalten;
eine noch nicht zugeordnete Client-URI bleibt bis zu belegter Dateizuordnung
unverändert, auch bei plattformabhängiger Pfadsyntax.
Die exakte offene Client-URI wird getrennt für Diagnostik, Navigation und
Versionsedits benutzt. Alias-Watcher erzeugen keine zweite Compilerquelle und
überschreiben keine offene Clientquelle. Ein symlinkter Workspace-Root wird
über seinen realen Ordner durchsucht, mit logischen Pfaden für die aufgenommenen
Dateien. Hardlink-Aliasse behalten das explizite editierbare Primärmapping.
Bei Löschmeldungen wird der aktuelle Zustand über den I/O-Adapter geprüft;
das Entfernen eines Alias allein entfernt keine weiterhin vorhandene Primärdatei.
Die Identitätsablage ist auf 40000 Pfadzuordnungen begrenzt.
Die Projektsuche fasst physische Dateialiasse bereits vor der Quellaufnahme
zusammen und bevorzugt einen vorhandenen nicht-symbolischen Projektpfad.
Unbekannte Datei-URIs aus `didOpen` werden über die begrenzte I/O-Queue
zugeordnet; folgende Dokumentnotifications und Requests behalten dabei ihre
Reihenfolge. Ein zweites Öffnen derselben Quelle unter einer anderen URI wird
mit einer Betriebsmeldung abgelehnt und ersetzt keinen offenen Clienttext.
Verschwindet die Primärdatei, bleibt ein vorhandener Hardlink unter derselben
Core-Identität verwendbar; geschlossene Navigation und Edits benutzen dann
die nachgewiesene vorhandene Dateiadresse.
Das gilt auch, wenn ein Watcher den überlebenden Alias statt der gelöschten
Primäradresse meldet. Gespeicherte Dateischlüssel bleiben für diese Zuordnung
verwendbar; auf Providern ohne Dateischlüssel gilt die belegte Aliasregistrierung.
Ein gültiger Vollersatz oder ein Wiederöffnen hebt Ablehnungs-/Resynczustände
für dieselbe kanonische Quellidentität auf, auch bei gewechselter Client-URI.
Ein weiterhin gültiger anderer offener Client behält dagegen seine Autorität.

Der Editorhost benutzt eine begrenzte Ownerqueue, zwei Analyseplätze und
höchstens einen neuesten ausstehenden Analyseauftrag. Auf der Ownerqueue
werden Wurzeln, Revision und Konfiguration gebunden. Ein Worker erstellt
den Capture für diese Revision, einschliesslich Parsing und Modellauflösung.
Nach einem akzeptierten Repository-Update erstellt der Worker den Capture
für die neue Revision. Explizite Compiles verwenden denselben Ablauf mit
eigenen Abbruchtoken und Laufkontexten. Auch Anfragen,
einschliesslich Formatierung und Diagrammprojektion, laufen nach kurzem Capture
einer unveränderlichen Hostsicht auf zwei begrenzten Sprachquery-Workern.
Antworten prüfen beim Rückweg Generation, Revision und Konfiguration erneut.
Bei Repository-Updates bereitet die Ownerqueue vor der Workspace-Mutation
die readonly Handles für den gesamten Batch vor. Ein Kapazitätsfehler
verwirft den Batch. Nach erfolgreicher Übernahme erhalten die Handles die
vom Workspace zugeteilten Revisionen.
Datei-I/O und ausstehende Compiles sind begrenzt; Überlast erhält einen
kontrollierten Fehler. Dateimeldungen für offene Dokumente überschreiben
keinen Clienttext. Ausstehende relevante Datei-I/O wird vor einer Sprachabfrage
abgeschlossen; zwischenzeitliche Dokumentänderung ergibt `ContentModified`.
Ein ungültiger Änderungsbatch verändert weder Quelltext noch Core-Revision;
weitere Deltas werden bis zur vollständigen Ersatznachricht oder Wiederöffnung
verweigert und über den Betriebskanal erklärt. Clientversionen erscheinen auch
bei No-op-Text in der vollständigen Diagnostikersetzung.

`workspace/didChangeConfiguration` akzeptiert ein Objekt `interlis` (oder das
Objekt direkt) mit optionalen Feldern `warningPolicy` (`ALLOW_WARNINGS` oder
`REJECT_WARNINGS`), `allowedLanguages` (`2.3`/`2.4`), `analysisBudget`,
`cacheLimits` und `resolutionPolicy`. `cacheLimits` akzeptiert `maxSyntaxEntries` und `maxRetainedSourceUtf16Units`. Budget-/Cachefelder entsprechen den
gleichnamigen öffentlichen Records. Policy enthält `preferWorkspaceSource`,
`modelSelections` als Array mit `modelName`, optional `modelVersion` und
`sourceHint`, sowie `sourcePriorities` als Array mit `sourceId` und ganzzahligem
`priority`. Ausgelassene Felder erhalten den bisherigen Wert, angegebene Arrays
ersetzen die bisherige Auswahl. Validierung erfolgt vor der atomaren
`Workspace.configure`-Mutation; ungültige Typen, unbekannte Felder, doppelte
Auswahlen und unzulässige Werte lassen die gesamte bisherige Konfiguration
stehen und erzeugen eine sichere Betriebsmeldung. Es gibt keine impliziten
HTTP-/Dateizugriffe durch den Resolver.

Die initialen lokalen Workspaceordner werden über einen begrenzten Hostadapter
eingelesen. Symlink-/Realpfade entscheiden über die Editierbarkeit, während
logische Client-URIs die Quellidentität erhalten. `.git`, `.gradle`, `build`
und `node_modules` werden bei der Suche ausgelassen; Grenzen sind 10000 Quellen
und 32 Millionen UTF-16-Einheiten für eine Entdeckung. Ein fehlgeschlagener
Ladevorgang wird nicht als erfolgreiche leere Projektaufnahme dargestellt.

Semantic Tokens benutzen Syntaxspannen, Trivia und gebundene Symbolkategorien;
mehrzeilige Strings/Kommentare werden in einzelne UTF-16-Zeilenspannen geteilt.
Folding ergänzt mehrzeilige Kommentartrivia zu Deklarationsbereichen.
Formatierung verwendet die gemeinsame Format-API mit dem Client-`tabSize`
(1–16 Leerzeichen) und erhaltenen Zeilenenden; Syntaxablehnung und Abbruch
erzeugen einen Fehler statt einer scheinbar erfolgreichen leeren Editliste.
Hover liefert Klartext, damit Dokumentation keinen aktiven Markupinhalt erzeugt.
`initialize` läuft einmal, Vorabrequests erhalten `ServerNotInitialized`;
nach Shutdown werden neue Requests abgelehnt. Der stdio-Prozess beendet sich
bei `exit` selbständig, Status 0 nach Shutdown, sonst 1. Interne Fehler nennen
eine sichere Fehlerkennung und enthalten keine serialisierte Exception.

Eine konfigurierbare kurze Entprellzeit darf auf wiederholte Hintergrunddiagnostik angewandt werden. Die Korrektheit darf nicht von einer bestimmten Millisekundenzahl abhängen. Eine explizite Definition-/Completion-Abfrage berücksichtigt zuvor angenommene Dokumentänderungen und wartet nicht auf eine beliebig lange Hintergrund-Queue.

Der Scheduler verwirft supersedierte ausstehende Hintergrundläufe. Laufende Arbeiten werden nach Möglichkeit abgebrochen. JVM-Parallelität wird begrenzt; virtuelle Threads können für Host-I/O nützlich sein, ersetzen aber kein CPU-Budget für Parser und Semantik. Die portable Workspace-API erhält keine Thread-/Future-Pflicht.

Auf der Ownerqueue erfasst der LSP-Server den revisionsgebundenen Auftrag. Der begrenzte Analyseexecutor führt `capture(request, token)` und `CompilerEngine.analyze(capture.request(), capture.reuse(), context, token)` aus. Die Ownerqueue prüft anschliessend die Übernahme mit `acceptAnalysis(capture, analysis)`. Nur ein angenommener, zur aktuellen Dokumentgeneration passender Stand geht an DiagnosticPublisher und Diagrammverbraucher. Quellupdates bleiben während der Engineberechnung bearbeitbar. Der Host hält keinen Workspace-Lock über den Engineaufruf und ruft nicht den synchronen Komfortpfad auf der Dokument-Notification-Queue auf. Abbruch- und interne Fehlerwege überspringen den vollständigen Commit; sie dürfen einen jüngeren erfolgreichen Stand nicht verdrängen.

Bei ungültigen Client-Änderungsbereichen darf der Server nicht raten und nachfolgende Deltas auf falschen Text anwenden. Er markiert den Dokumentzustand als unsynchronisiert, meldet den konkreten Fehler über den Betriebskanal und verlangt im eigenen Clientadapter eine vollständige Resynchronisation. Es wird keine nicht standardisierte LSP-Methode ohne passende Clientimplementierung erfunden. Bis zur Resynchronisation werden schreibende Sprachoperationen abgelehnt.

<a id="durchgängige-edit--und-abnahmesequenzen"></a>
## Durchgängige Edit- und Abnahmesequenzen

<a id="unvollständiges-attribut"></a>
### Unvollständiges Attribut

Ausgangsfixture: zwei Klassen `Building` und `Parcel` in derselben Datei, eine importierte Domäne und ein gültiges Attribut. Der Test verwendet ein vollständig gültiges Fixture aus der Workspace-Suite; die folgenden Fragmente beschreiben nur die Änderung.

1. Gültigen Stand analysieren; Definitionen und Diagrammknoten erfassen.
2. Attribut zu `height :` verkürzen, wobei `END Building;` erhalten bleibt.
3. Genau lokalisierte Syntaxdiagnose oder kleiner begründeter Diagnoseverbund; `Parcel` und Modell-/Topicstruktur bleiben verfügbar.
4. `CompiledSchema` für diese Wurzel wird nicht freigegeben.
5. Typ ergänzen, erneut analysieren; alte Diagnose wird entfernt.
6. Neue Analyse mit einer frischen Engine vergleichen; fachliche Daten und Diagnostik stimmen nach ID-Normalisierung überein.

<a id="fehlender-import-erscheint-später"></a>
### Fehlender Import erscheint später

1. `Survey` mit Import auf nicht verfügbares `Base` analysieren.
2. Negativen Lookup und `ILI-RES-0001` nachweisen.
3. Quelle mit `Base` hinzufügen, ohne `Survey` zu ändern.
4. Import und abhängige Typen neu auflösen; unveränderte Survey-Syntax darf wiederverwendet werden.
5. Zweiten gleichrangigen Kandidaten hinzufügen; eine Mehrdeutigkeit muss erkannt werden.
6. Kandidaten entfernen; der erfolgreiche ursprüngliche Zustand muss wieder entstehen.

<a id="gleichzeitiger-neuer-stand-und-alte-antwort"></a>
### Gleichzeitiger neuer Stand und alte Antwort

1. Capture für WorkspaceRevision 21 erstellen.
2. Host nimmt anschliessend Revision 22 an.
3. Analyse von 21 endet nach der Analyse von 22.
4. `acceptAnalysis` für 22 liefert `ACCEPTED`; für 21 anschliessend `STALE_NO_COMMIT`. Der letzte Reuse-Stand bleibt auf 22; Client bleibt auf 22.
5. Ein RenamePlan aus 21 wird abgelehnt, auch wenn der betroffene Name im neuen Dokument zufällig gleich geschrieben ist.
6. Revision 23 ändert nur eine Nachbardeklaration. Der neue Capture bietet den akzeptierten Stand 22 zur Wiederverwendung an; unveränderte eindeutige SymbolIds bleiben erhalten. Ein frischer Lauf bestätigt das fachliche Ergebnis.
7. Ein Snapshot aus einem anderen Capture bei gleicher WorkspaceRevision wird wegen abweichender Wurzeln oder Optionen zurückgewiesen. Ein Capture aus einer anderen Workspaceinstanz wird auch bei identischem Text nicht angenommen.

<a id="unicode-und-mehrere-deltas"></a>
### Unicode und mehrere Deltas

Fixture enthält Umlaut, Emoji, CRLF und eine leere letzte Zeile. Zwei LSP-Änderungen derselben Notification verschieben zunächst Text und ändern danach einen Bereich im verschobenen Zwischenstand. Ergebnistext, Parserdiagnose, Hover und Diagrammanker müssen die exakten UTF-16-Offsets teilen. Der Test wird auf JVM und im Browser ausgeführt.

<a id="speicher-und-abbruch"></a>
### Speicher und Abbruch

Mit bewusst kleinen Cachelimits werden wiederholt Quellen geändert, Snapshots gehalten und wieder freigegeben. Die Anzahl intern gehaltener Einträge bleibt innerhalb des Limits; ein externer alter Snapshot bleibt lesbar. Abbruch wird vor Parse, nach Deklarationsindex, nach Binding und vor Gate ausgelöst. Anschliessende erfolgreiche Läufe dürfen keine Diagnosen oder Bindungen aus dem abgebrochenen Lauf übernehmen.

<a id="atomare-repositoryübernahme-und-auswahlidentität"></a>
### atomare Repositoryübernahme und Auswahlidentität

`Workspace.configuration()` liefert die aktuelle unveränderliche Konfiguration.
Die zusätzlichen `applyBatch(updates,expectedRevision,configuration)` und
`applyBatch(updates,expectedRevision,configuration,expectedConfigurationFingerprint)`
installieren Quellen und Konfiguration atomar. Im zweiten Fall muss auch die
vollständige bisherige Konfiguration übereinstimmen; so gehen Cacheänderungen
während eines Downloads nicht verloren. Alle Prüfungen erfolgen vor jeder
Mutation, neue Quellrevisionen vergibt ausschliesslich der Workspace. Die
bestehende Zweiparametervariante bleibt erhalten.

`acceptAnalysis` vergleicht den Fingerprint des eingefrorenen Compilerrequests
mit dem der Analyse. Er bindet Quellrevisionen, Optionen und die tatsächliche
Resolverauswahl. Cacheänderungen bleiben semantisch neutral. Eine andere
WorkspaceRevision verhindert die Übernahme.

<a id="editorhost-diagnoseprosa-repositoryquellen-und-rootcompile"></a>
## Editorhost: Diagnoseprosa, Repositoryquellen und Rootcompile

`InterlisLanguageServerApi extends LanguageServer` exportiert `interlis/compile`
und `interlis/source` mittels LSP4J-JsonRequest über den realen stdio-Launcher.
`experimental.interlis.protocolVersion=1`, `compile=true`, `sourceContent=true`
werden ausgehandelt. Der folgende Diagrammvertrag ergänzt readonly Projektionen;
semantische Schreibfähigkeiten bleiben false.

`CompileModelParams(mode,textDocument,modelName,modelVersion)` hat die Modi
`current` und `workspace`. Current verlangt ein offenes editierbares Dokument
mit genauer LSP-Version; Workspace akzeptiert keine versteckte Dokumentauswahl.
Ohne explizite Auswahl liefert ein Mehrmodell-Dokument `selectionRequired` mit
geordneten `CompileReport.ModelChoice(modelName,modelVersion)`. Das kompiliert
noch nicht. BySource erhält Syntaxfehler; eine konkrete Auswahl benutzt ByName
mit Sourcehint. CompileReport enthält Outcome, immutable Auswahl und die
Gatezusammenfassung. Der aktuelle Dokumentstand wird vor dem Capture nochmals
geprüft; Generation-/Workspaceänderungen verhindern die Rückgabe eines alten
Erfolgs. Abbruch wird bis zum aktiven Host-/Compilerlauf weitergegeben.

`SourceContentParams(handle,expectedRevision)` akzeptiert ausschliesslich
sessionbezogene serverseitig ausgegebene Handles und exakte dezimale
SourceRevision-Strings. `SourceContent(uri,sourceRevision,text,readonly,origin,
digest,digestAlgorithm)` gibt den unveränderlichen Text mit seinem SHA-256/UTF-16BE
zurück. Das ist kein Originalbyte-Digest. Der Inhalt entspricht den
Navigationsbereichen derselben Revision; beliebige Datei-/HTTP-URIs werden
abgewiesen. Die begrenzte Registry behält Herkunft unabhängig von didOpen.
Rename, Formatting und CodeActions schreiben keine Repositoryquelle.

Diagnosesprache `diagnosticLanguage` ist auto/de/en; auto verwendet die
Initialisierungs-Locale, mit EN-Fallback. Die zusätzliche strikte Hostkonfiguration
enthält geordnete repositories, offline, den expliziten absoluten cacheDirectory,
modelPins, sourcePins und optionales resolutionLock-XML. Leere Cache-/Lockstrings
deaktivieren Persistenz beziehungsweise Replay. Host- und Compilerkonfiguration
werden vor Übernahme gemeinsam validiert; ungültige Änderungen erhalten beide
bisherigen Stände. UI-/Launcherfelder gehören nicht in diesen Decoder.
`RepositoryEditorTest` prüft echte transitive Quellen, frische Serverinstanzen,
Offline ohne HTTP, Revalidierung, Dirty-Overrides, Rootauswahl, lokalisierte
RelatedInformation, hierarchische Outline und Readonly nach didOpen.

CompileReport.Summary ist ein typisierter immutable Wert mit snapshotId,
modelCount, reasons, diagnostics, cancellationReason und failureId; nicht
verfügbare Werte sind leere Strings/Listen. DiagnosticEntry enthält code,
severity, lokalisierte message, uri und range (zwei UTF-16-Coordinate-Werte,
bei globalen Diagnosen leer und uri leer). LspCompileMapper verwendet dafür
allein `requestDiagnostics()` des Gateergebnisses. Unbeteiligte IDE-Problems
werden nicht in den Rootreport kopiert. Bei der Editordiagnostik
steht pro fehlender Importstelle genau eine Meldung. Wenn die Beschaffung
dieselbe Stelle meldet, enthält diese Meldung ihre Suchdetails.

<a id="versionierte-readonly-diagramme-für-editorhosts"></a>
### Versionierte readonly Diagramme für Editorhosts

`InterlisLanguageServerApi` ergänzt `interlis/diagram(DiagramRequest)` und
`interlis/diagramNavigate(DiagramNavigationParams)`. Protokollversion1 und
DiagramDocument1.0 werden zusammen mit einer zufälligen `serverInstanceId`
ausgehandelt. `diagram=true` bezeichnet die readonly Projektion, weiterhin gilt
`semanticEditing=false`.

DiagramRequest enthält Request-ID, genaue offene LSP-Dokumentversion, optionale
opaque Symbol-IDs und streng validierte DiagramOptions1.0. Ohne Symbolauswahl
sind nur Modellwurzeln der expliziten Quelle ausgewählt. Die reine Projektion
benutzt den angenommenen unveränderlichen AnalysisSnapshot; sie startet keine
zweite Sprachinterpretation. Die Antwort enthält ein JSON-Objekt des kanonischen
DiagramDocument-Codecs, keine JSON-Zeichenkette, und zusätzlich Root-URI,
Clientversion, WorkspaceRevision, Snapshot-ID und die erfassten Dokumentversionen.
Fehlerhafte Quellen behalten ihre wirkliche PARTIAL-Completeness.

Grenzen: 500 Knoten, 1000 Kanten, 200 Member pro Knoten, 500 Container,
10000 Member insgesamt und 4000000 UTF-16-Codeeinheiten des kodierten Dokuments.
Angeforderte Budgets über diesen Hostgrenzen werden abgewiesen. Erreicht die
Projektion ihr explizites Budget, bleiben LIMITED und die Projektionshinweise
erhalten; zusätzliche harte Serialisierungsgrenzen werden abgewiesen. Queryworker
bereiten Diagrammantwort und Quellanker vor. Erst nach erfolgreicher Annahme
registriert die Ownerqueue das Diagramm und schliesst den Request ab.
Vor der Annahme erkannte Abbrüche verhindern die Registrierung.
Die Navigationsregistry behält höchstens 16 veröffentlichte Diagramme nach
Zugriffsreihenfolge. Shutdown löscht sie. Navigation prüft
Server-, Diagramm-, Snapshot-, Workspace- und Dokumentidentität erneut und löst
nur einen tatsächlich publizierten Quellanker auf. Alte Identitäten liefern
ContentModified, fehlende Anker RequestFailed, ungültige Eingaben InvalidParams.
Readonly Repositoryanker verwenden ausschliesslich die bestehenden Quellhandles.

`InterlisLanguageClientApi` erhält nach angenommener Analyse die leichte
`interlis/analysisReady(AnalysisReady)`-Notification mit Protokoll-, Server-,
Workspace-, Snapshot- und Dokumentversionen; sie berechnet selbst kein Diagramm.
Der Client verwirft alte Requests/Layoutgenerationen und fordert nur für offene
Panels neu an. `DiagramProtocolTest` und `LspProcessTest` prüfen diese Verträge,
einschliesslich CRLF/Emoji, Partial, readonly Imports und realem stdio-JSON.

<a id="versionsgebundene-sourcediagrammselektion"></a>
### versionsgebundene Source→Diagrammselektion

`interlis/diagramSelect(DiagramSelectionParams): DiagramSelectionResult` ist eine
readonly Protokoll1-Anfrage. Sie nennt Server-/Diagramm-/Snapshotidentität,
versionierte Root- und Source-Dokumente sowie die ursprüngliche UTF-16-Position.
Die Java-`LanguageQueries.symbolAt`-Abfrage liefert das Symbol; ausschliesslich
publizierte Container-/Knoten-/Member-/Kantenidentitäten dieses Symbols werden in
Projektionsreihenfolge zurückgegeben. Unbekannte Cursorpositionen liefern eine
leere Auswahl, niemals einen Label-/Offset-Fallback. Root-/Sourceversion,
Workspace-/Snapshotstand und readonly Handle müssen aktuell sein; Abweichung
liefert ContentModified, ungültige UTF-16-Grenzen InvalidParams. Auch selektierte
Verwendungen beziehen sich auf das Java-gebundene Symbol. Listen werden kopiert.
Die Capability `experimental.interlis.diagramSelection=true` kündigt die Anfrage
an; ihre Selektion schreibt keine Quelle und erteilt keine Editbefugnis.

<a id="editorpläne-und-geprüfte-dokumentationsexporte"></a>
### Editorpläne und geprüfte Dokumentationsexporte

`EditorAssistanceService` im Compilerquery-Package plant reine Operationen aus
aktueller Syntax und Bindungsfakten. `EditorEditPlan` besitzt Snapshot, SourceId,
SourceRevision, kopierte UTF-16-TextEdits und ein absolutes Caretziel im Ergebnis.
`EditorIndentOptions` begrenzt Tabgrössen auf1–16. Blockschluss benötigt einen
echten Zeilenumbruch nach dem ersten vollständigen Kopfgleichheitszeichen;
Wertzuweisungen, Kommentare, Strings und vorhandene END werden ausgeschlossen.
Semikolonreparaturen benötigen strukturierte Parsererwartung und erfolgreiche
Recovery-Gegenprüfung. Importlöschung benötigt fehlerfreie vollständige Bindung
und keine Verwendung ausserhalb des Import-Sites. Der LSP liefert QuickFixes
nur als versionierte DocumentChanges auf editierbaren offenen Quellen.

`EditorAssistanceService.complete` ergänzt die unveränderte allgemeine
`LanguageQueries.complete` um editorbezogene Slots und native Snippets.
`CompletionCandidate.snippet` markiert Snippet-Syntax; der Vierargumentkonstruktor
bleibt Plaintext. Die Extension führt nur native Placeholder-/Cursorbefehle aus.
Ein installierter GUI-Gegenfall belegt die Cursorgrenze von Standard-
`textDocument/onTypeFormatting`: END wird eingefügt, der Cursor steht am END-Ende.
Deshalb verhandelt `capabilities.experimental.interlis.editorAssist=true` genau
einen alternativen `interlis/editorAssist`-Pfad. Er liefert denselben Java-Plan
mit URI, genauer LSP-Version, Server-/Snapshotidentität und resultierendem Caret.
Der Client führt nach echtem Enter nur native versiongeprüfte Edits/Cursorwahl
aus. Bei dieser Verhandlung wird kein onTypeFormatting-Provider registriert;
der Standardhandler liefert ebenfalls keine zweite Einfügung. Ohne Verhandlung
bleibt Standard-onTypeFormatting verfügbar; der Customrequest wird abgewiesen.
Veraltete Versionen liefern ContentModified, Kommentare/Wertzuweisungen null.

`interlis/export(ExportArtifactParams): ExportArtifact` erfordert Protokoll1,
versioniertes Rootdokument, explizite Auswahl bei mehreren Modellen, eines der
sechs Formate MARKDOWN/HTML/DOCX/MERMAID/PLANTUML/GRAPHML und streng geprüfte
Darstellungsoptionen. Die Hostcompile akzeptiert nur das aktuelle Rootschema.
Dokument-/Abhängigkeitsrevisionen und geschlossene Dateiinhalte werden vor
Antwort erneut geprüft. Das Ergebnis besitzt Medientyp, utf8/base64, Dateinamen,
Server-/Snapshot-/Workspace-/Root-/Versionsprovenienz und Formatgrenzen.
Ausgaben über8MB werden abgewiesen; ungültige Modelle ergeben RequestFailed,
veraltete Quellen ContentModified. Generierung/Übertragung bleiben abbrechbar.
`experimental.interlis.documentation=true` kündigt nur den implementierten
Exportvertrag an. SVG/PNG bleiben ausschliesslich aktuelle UI-Viewexporte.
