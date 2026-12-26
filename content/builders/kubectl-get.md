---
command: kubectl-get
base: kubectl get
style: posix
platforms: [any]
source: authored
safety: null
status: draft
arguments:
  - id: resource
    label: Resource type
    placeholder: pods
    required: true
    position: 0
    explain: Kubernetes resource kind to query (for example pods, deployments, svc, nodes).
    quote: auto
options:
  - id: all-namespaces
    flag: -A
    long: --all-namespaces
    label: Search all namespaces
    explain: List matching resources across every namespace in the cluster.
    group: Scope
    exclusiveGroup: scope
    takesValue: false
    requires: []
    conflictsWith: [namespace]
    danger: null
  - id: watch
    flag: -w
    long: --watch
    label: Watch live updates
    explain: Keep the connection open and stream state changes as they occur.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: show-labels
    flag: null
    long: --show-labels
    label: Show resource labels
    explain: Append a LABELS column displaying every key-value label on each item.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: namespace
    flag: -n
    long: --namespace
    label: Target namespace
    explain: Query resources inside this specific namespace instead of the context default.
    group: Scope
    exclusiveGroup: scope
    takesValue: true
    valueLabel: Namespace
    valuePlaceholder: kube-system
    joiner: space
    requires: []
    conflictsWith: [all-namespaces]
    danger: null
  - id: output
    flag: -o
    long: --output
    label: Output format
    explain: Format results as wide columns, YAML, JSON, or resource names.
    group: Output
    takesValue: true
    choices: [wide, yaml, json, name]
    valueLabel: Format
    valuePlaceholder: wide
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: selector
    flag: -l
    long: --selector
    label: Label selector
    explain: Filter resources matching label expressions such as app=web,env=prod.
    group: Filters
    takesValue: true
    valueLabel: Selector
    valuePlaceholder: app=frontend
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: field-selector
    flag: null
    long: --field-selector
    label: Field selector
    explain: Filter server-side by object field values such as status.phase!=Running.
    group: Filters
    takesValue: true
    valueLabel: Field filter
    valuePlaceholder: status.phase!=Running
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: sort-by
    flag: null
    long: --sort-by
    label: Sort by JSONPath
    explain: Sort table rows by a JSONPath field such as .metadata.creationTimestamp.
    group: Filters
    takesValue: true
    valueLabel: JSONPath
    valuePlaceholder: .metadata.creationTimestamp
    joiner: equals
    requires: []
    conflictsWith: []
    danger: null
presets:
  - label: All pods across cluster
    values:
      all-namespaces: true
      output: wide
      resource: pods
  - label: Watch namespace pods
    values:
      namespace: default
      watch: true
      resource: pods
  - label: Find non-running pods
    values:
      all-namespaces: true
      field-selector: status.phase!=Running
      resource: pods
examples:
  - values:
      all-namespaces: true
      output: wide
      resource: pods
    expect: "kubectl get -A -o wide pods"
  - values:
      namespace: kube-system
      watch: true
      resource: pods
    expect: "kubectl get -w -n kube-system pods"
  - values:
      all-namespaces: true
      show-labels: true
      selector: app=frontend
      resource: pods
    expect: "kubectl get -A --show-labels -l app=frontend pods"
  - values:
      all-namespaces: true
      field-selector: status.phase!=Running
      resource: pods
    expect: "kubectl get -A --field-selector 'status.phase!=Running' pods"
---
