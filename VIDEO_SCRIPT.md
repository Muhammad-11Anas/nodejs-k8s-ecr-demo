# 5-Minute Demo Video Script

A tight, timestamped script for the screen-recording. Each block has **what to show**
(on screen) and **what to say** (voice-over). Record at 1080p, hide secrets (account ID is
fine to show; never show your `.pem` contents or access keys). Practice once so you land at 5:00.

> **Pre-flight (do BEFORE you hit record):** instance running, `minikube status` healthy,
> the deployment applied at **1 replica**, the `socat` bridge already running, and the app open
> in a browser tab. You want the demo to *work on the first click* — don't debug on camera.

---

## 0:00–0:30 — Intro  [~75 words]

**Show:** Your face cam or the title slide of your report (project title + your name).

**Say:**
> "Hi, I'm [name]. In this project I built a simple Node.js web app, containerized it with
> Docker, pushed the image to Amazon ECR, and deployed it to a single-node Kubernetes cluster
> running on one EC2 instance — all inside the AWS Free Tier. The app shows a live timestamp,
> the pod's hostname, and a visitor counter, and it has a health endpoint. Let me walk you
> through the code, the image, and a live demo including scaling."

---

## 0:30–1:30 — The code on GitHub  [~150 words]

**Show:** Your GitHub repo. Slowly scroll the file tree, then open two files.

**Say:**
> "Here's the public GitHub repo. At the root we have `server.js`, `package.json`, the
> `Dockerfile`, and a `k8s` folder with the Kubernetes manifests.
>
> `server.js` is a minimal Express app. The home route increments an in-memory visitor counter,
> reads the hostname — which inside Kubernetes is the pod name — and renders an HTML page with
> the current timestamp. Notice the `/health` route returns JSON with status 200; Kubernetes
> uses that for its probes, and it deliberately does **not** touch the counter.
>
> The `Dockerfile` uses `node:22-alpine` — the current LTS, since Node 18 is end-of-life — copies
> `package.json` first to cache the dependency layer, installs only production dependencies, and
> runs as the non-root `node` user. And in `k8s/`, `deployment.yaml` defines one replica with
> health probes, and `service.yaml` is a NodePort service on port 30080."

**Tip:** Have these files already open in tabs so you just switch, not load.

---

## 1:30–2:00 — The image in Amazon ECR  [~75 words]

**Show:** AWS Console → ECR → your `nodejs-k8s-demo` repository → the image with its tag and size.

**Say:**
> "I built the image and pushed it to Amazon ECR — Amazon's private container registry. Here's
> the repository, with my image tagged `v1`. It's about 150 megabytes, comfortably under the
> ECR free-tier limit. This is the exact artifact that gets deployed — same image locally, in
> the registry, and on the cluster, which is the whole point of containers."

---

## 2:00–2:30 — EC2 + SSH  [~75 words]

**Show:** EC2 console with the **running t3.micro** (point at type + public IP), then your
terminal already SSH'd in (or run `minikube status` + `kubectl get nodes`).

**Say:**
> "Everything runs on this single EC2 instance — a t3.micro on Amazon Linux 2023. I chose
> t3.micro because Minikube's Docker driver needs two vCPUs, which t2.micro doesn't have. I'm
> SSH'd in here, and `kubectl get nodes` shows one Ready node — that's my single-node Minikube
> Kubernetes cluster running right on the EC2 box."

---

## 2:30–3:30 — Live demo: pods, service, browser  [~150 words]

**Show:** Run these live, letting output appear:
```bash
kubectl get pods -o wide
kubectl get svc nodejs-app
```
Then switch to the browser at `http://<EC2_PUBLIC_IP>:30080`.

**Say:**
> "Let's look at what's deployed. `kubectl get pods` shows one pod running my container. `kubectl
> get svc` shows the NodePort service exposing port 30080.
>
> Now the live app — I'm hitting the EC2 instance's **public IP** on port 30080 from my browser.
> There it is: the current server time, the pod ID — which matches the pod name from `kubectl`
> a second ago — and the visitor counter. This is served from inside the Kubernetes cluster, out
> through the NodePort, to the public internet."

**Tip:** Visually match the hostname in the browser to a pod name in the terminal — that
connection is what graders love.

---

## 3:30–4:00 — Refresh + /health  [~75 words]

**Show:** Refresh the browser two or three times (counter climbs, timestamp changes). Then open
`http://<EC2_PUBLIC_IP>:30080/health` (or show `curl -i .../health`).

**Say:**
> "When I refresh, the timestamp updates on every request and the visitor counter increments —
> so it's genuinely dynamic, not a static page. And here's the health endpoint: it returns JSON
> with status ok, the hostname, and uptime, and an HTTP 200. That's exactly what Kubernetes
> checks with its readiness and liveness probes to know the app is healthy."

---

## 4:00–4:30 — Scaling demo  [~75 words]

**Show:** Run live:
```bash
kubectl scale deployment nodejs-app --replicas=2
kubectl get pods -o wide
for i in $(seq 1 6); do curl -s http://localhost:30080/health | grep -o '"hostname":"[^"]*"'; done
```

**Say:**
> "Now the power of Kubernetes — scaling. I'll scale to two replicas. `kubectl get pods` now
> shows two pods with different names. Watch this curl loop: because each request is a new
> connection, the NodePort service load-balances across both pods — you can see two different
> hostnames in the responses. That's horizontal scaling with zero code changes."

---

## 4:30–5:00 — Conclusion + teardown  [~75 words]

**Show:** Either run `kubectl scale ... --replicas=1` then `minikube delete`, or show the EC2
console mid-**Terminate**, ending on the title/thank-you slide.

**Say:**
> "To recap: I built a Node app, containerized it, stored it in ECR, and deployed and scaled it
> on Kubernetes on a single Free-Tier EC2 instance — reachable publicly over a NodePort. The
> last and most important step for cost safety is teardown: I delete the Minikube cluster,
> terminate the EC2 instance, and delete the ECR repo, so my total AWS cost stays at zero.
> Thanks for watching."

---

### Recording checklist
- [ ] Resolution 1080p; font size in terminal bumped up so commands are readable.
- [ ] Browser zoomed to ~125% so the app card is clearly visible.
- [ ] `.pem` file and any access keys never on screen.
- [ ] One dry run end-to-end; confirm you finish under 5:00.
- [ ] Re-open the app tab and reset to 1 replica before the real take (counter starting low looks cleaner).
