# Proto Contracts

Protocol Buffer definitions for gRPC communication between services.

## Planned (Milestone 2+)

```
proto/
  template/
    v1/
      template.proto   — TemplateService gRPC definition
```

The Campaign Service will call the Template Service via gRPC using these contracts.
Both services must compile from the same .proto source to guarantee compatibility.

No proto files are included in Milestone 1.
