# Additional diagrams

Gantt chart, bare body:

```gantt
title Plan
dateFormat YYYY-MM-DD
section Work
Task :a1, 2024-01-01, 3d
```

Gantt chart, full Mermaid header:

```gantt
gantt
title Full Plan
dateFormat YYYY-MM-DD
section Work
Task :a2, 2024-02-01, 4d
```

Class diagram, bare body:

```class
class Animal {
  +String name
  +eat()
}
```

Class diagram, full Mermaid header:

```class
classDiagram
class Vehicle {
  +String model
  +drive()
}
```

Sequence diagram, bare body:

```sequence
Alice->>Bob: Hello
```

Sequence diagram, full Mermaid header:

```sequence
sequenceDiagram
Carol->>Dave: Full Hello
```
