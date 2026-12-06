export const kubernetesServiceToPodRouting = {
  engine: 'topology',
  slug: 'kubernetes-service-to-pod-routing',
  title: 'Kubernetes Service-to-Pod Routing',
  subtitle:
    'Trace how Ingress, ClusterIP Service selectors, EndpointSlices, and Readiness probes route live traffic.',
  category: 'kubernetes',
  zones: [
    { id: 'edge', title: 'Cluster Edge (Ingress)' },
    { id: 'service', title: 'Service & EndpointSlices' },
    { id: 'pods', title: 'Backing Pods (app=myapp)' },
  ],
  nodes: [
    {
      id: 'ingress-ctrl',
      zoneId: 'edge',
      label: 'Ingress Controller',
      port: 'HTTPS :443 -> svc/myapp:80',
      risk: 'safe',
      command: 'kubectl get ingress -o wide && kubectl describe ingress myapp | grep -A 6 "Rules:"',
      output:
        'NAME    CLASS   HOSTS             ADDRESS        PORTS     AGE\nmyapp   nginx   app.example.com   203.0.113.50   80, 443   4d\nRules:\n  Host             Path  Backends\n  ----             ----  --------\n  app.example.com  /     myapp:80 (10.244.1.12:8080,10.244.2.19:8080)',
      explanation:
        'Terminates external TLS and routes HTTP host/path rules to the internal Kubernetes Service name and port.',
      whatToLookFor:
        'Check the `Backends` column in `describe ingress`: if it prints `<error: endpoints "myapp" not found>` or empty parentheses, the Ingress points to the wrong Service name or port.',
    },
    {
      id: 'k8s-service',
      zoneId: 'service',
      label: 'Service (ClusterIP)',
      port: '10.96.42.18:80 -> targetPort 8080',
      risk: 'safe',
      command: 'kubectl describe service myapp',
      output:
        'Name:              myapp\nNamespace:         default\nSelector:          app=myapp\nType:              ClusterIP\nIP:                10.96.42.18\nPort:              http  80/TCP\nTargetPort:        8080/TCP\nEndpoints:         10.244.1.12:8080,10.244.2.19:8080',
      explanation:
        'Provides a stable virtual IP and internal DNS name (`myapp.default.svc.cluster.local`) even as ephemeral Pod IPs are recreated during rollouts.',
      whatToLookFor:
        'Verify `Selector: app=myapp` matches your Pod labels exactly and `TargetPort: 8080/TCP` matches the actual port your container listens on.',
    },
    {
      id: 'k8s-endpoints',
      zoneId: 'service',
      label: 'EndpointSlice (v1.33+ Standard)',
      port: '2 Ready, 1 NotReady',
      risk: 'safe',
      command: 'kubectl get endpointslice -l kubernetes.io/service-name=myapp',
      output:
        'NAME          ADDRESSTYPE   PORTS   ENDPOINTS                 AGE\nmyapp-7vzhx   IPv4          8080    10.244.1.12,10.244.2.19   4d',
      explanation:
        'Tracks every Ready Pod IP behind the Service (Kubernetes 1.33+ deprecated `v1 Endpoints` in favor of `discovery.k8s.io/v1 EndpointSlice`).',
      whatToLookFor:
        'If `ENDPOINTS` is `<unset>` or empty, either the Service selector labels do not match your Pods or every Pod is failing its `readinessProbe`.',
    },
    {
      id: 'pod-ready',
      zoneId: 'pods',
      label: 'Healthy Pods (Ready 1/1)',
      port: '10.244.1.12:8080 & .2.19:8080',
      risk: 'safe',
      command: 'kubectl get pods -l app=myapp -o wide --show-labels',
      output:
        'NAME          READY   STATUS    RESTARTS   IP            NODE        LABELS\nmyapp-a1b2c   1/1     Running   0          10.244.1.12   worker-01   app=myapp\nmyapp-d3e4f   1/1     Running   0          10.244.2.19   worker-02   app=myapp\nmyapp-g5h6i   0/1     Running   0          10.244.2.21   worker-02   app=myapp',
      explanation:
        'Only pods passing their `readinessProbe` (`READY 1/1`) are marked ready in EndpointSlices and receive live traffic.',
      whatToLookFor:
        'Notice `10.244.2.21` is `0/1 Running`—so it is intentionally excluded from the EndpointSlice IP list above.',
    },
    {
      id: 'pod-notready',
      zoneId: 'pods',
      label: 'Unready Pod (0/1)',
      port: '10.244.2.21 (Excluded)',
      risk: 'caution',
      command: 'kubectl describe pod myapp-g5h6i | grep -A 6 "Events:"',
      output:
        'Events:\n  Type     Reason     Age                From     Message\n  ----     ------     ----               ----     -------\n  Warning  Unhealthy  12s (x4 over 42s)  kubelet  Readiness probe failed: HTTP probe failed with statuscode: 503',
      explanation:
        'Kube-proxy automatically pulls failing pods out of Service rotation without killing them until their readiness endpoint returns 200 again.',
      whatToLookFor:
        'Check why `/ready` or `/health` returned `503` (e.g., DB warmup, cache not loaded, or wrong `readinessProbe.httpGet.port`).',
    },
  ],
  flows: [
    {
      id: 'flow-svc-pods',
      from: 'Service 10.96.42.18:80',
      to: 'Ready Pods :8080',
      protocol: 'kube-proxy Load Balance',
      label: 'Test In-Cluster DNS & Service Routing',
      risk: 'safe',
      command:
        'kubectl run tmp-curl --rm -it --restart=Never --image=curlimages/curl -- curl -i -sS http://myapp.default.svc.cluster.local/health',
      output:
        'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"status":"ok","pod":"myapp-a1b2c"}\npod "tmp-curl" deleted',
      explanation:
        'Launches a disposable curl pod inside the cluster to test CoreDNS resolution and Service-to-Pod load balancing directly, isolating Ingress issues from Service issues.',
      whatToLookFor:
        'If this returns `200 OK` while external HTTPS returns `502`/`404`, your Service and Pods are healthy and the bug is strictly in Ingress or TLS.',
    },
  ],
};
