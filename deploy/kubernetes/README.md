# Kubernetes deployment

Create the referenced secret before applying the manifests:

```bash
kubectl create secret generic capacity-service-secrets \
  --from-literal=DATABASE_URL='postgresql://...' \
  --from-literal=REDIS_URL='redis://...' \
  --from-literal=JWT_SECRET='replace-with-at-least-32-characters'
```

In production, use an external secret manager rather than committing secret values. Apply the
manifests after publishing the image and changing the image reference in `deployment.yaml`.
