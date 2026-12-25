# Entwicklung und Veröffentlichung

Das Projekt verwendet den Gradle-Wrapper mit JDK 25. Node.js ab 22 muss für `packageTest` im PATH sein. Alternativ setzt man `-PnodeExecutable=/pfad/zu/node` oder `INTERLIS_NODE`. Auf Windows startet `gradlew.bat` dieselben Aufgaben.

```sh
./gradlew --refresh-dependencies check packageTest
./gradlew test --tests '*DiagramProtocolTest'
./gradlew --include-build ../interlis-compiler check packageTest
```

`check` führt die JUnit-Tests im Java-Modul aus. `packageTest` entpackt das echte ZIP und prüft beide Startskripte, Lizenzdateien, Protokollverträge, Versionsausgabe und den nativen stdio-Start bis zum Shutdown. Der letzte Aufruf ersetzt die Compiler-Snapshots durch ein lokales Gradle Composite Build. Für einen normalen Checkout genügt das öffentliche [Snapshot-Repository](https://jars.sogeo.services/snapshots/). `interlisVersion` wählt die SDK-Version, `version` die eigene Version in `gradle.properties`.

`./gradlew distZip` erzeugt `build/distributions/interlis-lsp-distribution-0.2.0-SNAPSHOT.zip`. Für eine private, temporäre Integration mit der Extension eignet sich

```sh
./gradlew -PlspTestRepository="$PWD/build/local" publishLspSnapshotPublicationToLspTestRepository
```

Die CI prüft Linux und Windows. Erst nach beiden erfolgreichen Prüfungen lädt ein Push auf `main` das geprüfte Linux-ZIP als plattformunabhängigen Snapshot hoch. `-PtestedDistribution` verwendet dazu die heruntergeladene Datei aus `build/distributions` ohne Neubau. Die CI vergleicht anschliessend den öffentlichen Download byteweise. Die Umgebung `jvm-snapshots` enthält die SOGEO-Zugänge. Pull Requests und manuelle Prüfläufe veröffentlichen nichts.
