# LSP und Editorintegration

Der JVM-Server verwendet LSP über stdin/stdout. `./gradlew installDist` erzeugt den
modularen Launcher unter `build/install/interlis-lsp/bin/interlis-lsp`.
Unter Windows heisst er `interlis-lsp.bat`. Der Editor besitzt den
Clientprozess und dessen Konfiguration. Server-Logs verwenden die vom
Protokoll getrennten Kanäle.

Der Editor sendet versionierte Dokumentänderungen. Diagnosen erscheinen
für den aktuellen Stand. Navigation, Hover, Vervollständigung, Rename und
Formatierung verwenden die [Serververträge](../contracts/lsp.md).
Repositoryquellen sind im Editor lesbar und die Auflösung läuft über die
explizite Hostkonfiguration. Die Diagnoseprosa kann auf Deutsch oder
Englisch konfiguriert werden.

`./gradlew distZip` erzeugt das Maven-Distributions-ZIP
`guru.interlis:interlis-lsp-distribution:0.2.0-SNAPSHOT@zip`. Es enthält die
LSP-Module unter `interlis-lsp/lib`, TypeScript-Verträge unter `types`, die
JSON-Schemas unter `schemas` sowie die Lizenzen. Der Server startet mit Java
25 und `--module-path interlis-lsp/lib --module guru.interlis.lsp/guru.interlis.lsp.Main`. Revisionstreue Editorbefehle können kompilieren, unveränderliche
Diagramme abfragen und geprüfte Dokumentationsausgaben anfordern.
Der gemeinsame Viewer behandelt Navigation und Layout in der UI.

## Aufruf und Lebenszyklus

```sh
build/install/interlis-lsp/bin/interlis-lsp --version
build/install/interlis-lsp/bin/interlis-lsp
```

`--version` ist die einzige unterstützte Option. Als einziges Argument gibt sie `interlis-language-server <Version>+<Commit>` aus und beendet den Prozess mit Code 0. Ohne Argumente startet der stdio-Dienst. Das Startskript verwendet `JAVA_HOME` oder Java aus dem PATH. `INTERLIS_LSP_OPTS` übergibt JVM-Optionen, zum Beispiel `-Xmx2g`.

Der Client sendet `initialize` und `initialized` vor den Dokumentereignissen. `serverInfo.version` enthält dieselbe Buildkennung. Positionen verwenden UTF-16. Zum Beenden zuerst die Antwort auf `shutdown` abwarten und dann `exit` senden. Reguläres Ende liefert 0, ein Abbruch ohne Shutdown liefert 1.

## Konfiguration

Die Einstellungen stehen im JSON-Objekt `initializationOptions` oder später in `workspace/didChangeConfiguration.settings`. Eine Hülle namens `interlis` ist optional. Beispiel für einen Client mit lokalen Modellen und deutschen Meldungen

```json
{
  "repositories": ["file:///srv/interlis/models/"],
  "offline": true,
  "diagnosticLanguage": "de",
  "allowedLanguages": ["2.3", "2.4"],
  "warningPolicy": "ALLOW_WARNINGS"
}
```

| Schlüssel | Wirkung |
|---|---|
| `repositories` | Bis zu 16 geordnete Basis-URIs für `ilimodels.xml` mit `https`, `http` oder `file`, ohne Zugangsdaten, Query oder Fragment. Im Server anfangs leer. |
| `offline` | `true` unterbindet Netzabrufe. Standard `false`. |
| `cacheDirectory` | Absoluter Pfad für den persistenten Modellcache. Leer oder initial deaktiviert. |
| `modelPins` | Liste von Objekten mit `modelName`, `modelVersion`, `sourceId` und `sha256`, um ein Modell an eine bestimmte Quelle zu binden. |
| `sourcePins` | Liste mit `sourceId` und `sha256` für die erwarteten Quellbytes. Beide Pin-Listen sind anfangs leer. |
| `resolutionLock` | XML-Inhalt einer Auflösungssperre. Leer deaktiviert die Wiedergabe. |
| `diagnosticLanguage` | `de`, `en` oder `auto` (Vorgabe, Client-Locale mit englischem Fallback). |
| `allowedLanguages` | Freigegebene Sprachversionen als Strings. Vorgabe sind beide Versionen aus dem Beispiel. |
| `warningPolicy` | `ALLOW_WARNINGS` erlaubt Warnungen. `REJECT_WARNINGS` verweigert bei Warnungen die Freigabe. |
| `resolutionPolicy` | `preferWorkspaceSource` bevorzugt lokale Quellen. `modelSelections` wählt je `modelName` optional `modelVersion` und `sourceHint`. `sourcePriorities` ordnet einer `sourceId` eine ganzzahlige `priority` zu. |
| `cacheLimits` | `maxSyntaxEntries` begrenzt die Zahl der Syntaxeinträge und `maxRetainedSourceUtf16Units` den behaltenen Quelltext in UTF-16-Einheiten. |
| `analysisBudget` | Obergrenzen für Quellgrösse (`maxSourceUtf16Length`, `maxTotalSourceUtf16Length`), Parser (`maxTokens`, `maxSyntaxNodes`, `maxRecoveryEvents`, `maxParseRuleDepth`), Semantik (`maxSemanticWorkUnits`), Diagnosen (`maxDiagnostics`) und Zahlen (`maxNumericLiteralDigits`, `maxAbsoluteDecimalExponent`). |

Für fehlende Einstellungen gelten zunächst die SDK-Vorgaben. Bei späteren Änderungen bleiben ausgelassene Felder erhalten. Unbekannte Schlüssel oder ungültige Werte verhindern die Übernahme der Änderung.
