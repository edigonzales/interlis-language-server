---
name: check-lsp-distribution
description: Prüfe Änderungen am INTERLIS-Serverstart, am stdio-Protokoll oder am Maven-ZIP einschliesslich der Editorverträge und der lokalen Extension-Anbindung.
---

Lies [Entwicklung](../../../docs/development.md). Prüfe bei SDK-Änderungen zuerst mit `--include-build ../interlis-compiler`, bei der Abnahme gegen den öffentlichen Snapshot.

1. Wähle die betroffene JUnit-Klasse mit `./gradlew test --tests '*DiagramProtocolTest'` oder dem passenden Klassennamen.
2. Starte `./gradlew packageTest`. Prüfe bei einem Fehler das entpackte Verzeichnis `build/tested LSP ä/interlis-lsp`. Vergleiche `--version` mit `git rev-parse HEAD`. Prüfe Framing, Versionsnummer der Diagnose und Serverende.
3. Bei Änderungen der Editorverträge verwende in interlis-vscode `npm run dev:prepare -- --local`. Überprüfe dort die generierten Typen und das Paket mit dem echten Client. Veröffentliche aus diesem Ablauf nichts.
