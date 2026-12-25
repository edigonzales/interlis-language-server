# INTERLIS Language Server

Der Server unterstützt INTERLIS 2.3 und 2.4 über LSP. Er liefert Diagnosen, Navigation, Vervollständigung, Formatierung und Diagrammdaten für [INTERLIS Editor](https://github.com/edigonzales/interlis-vscode) und andere Clients.

## Voraussetzungen

Java 25, für den Build ein JDK 25 und Git. Der Pakettest benötigt Node.js ab 22.

## Schnellstart

```sh
./gradlew installDist
build/install/interlis-lsp/bin/interlis-lsp --version
```

Die Ausgabe enthält Version und Git-Commit. Ohne Argumente wartet der Server auf JSON-RPC über stdin. Unter Windows gibt es `gradlew.bat` und `interlis-lsp.bat`.

## Dokumentation

[Anleitung, Konfiguration, Protokoll und Entwicklung](docs/README.md)
