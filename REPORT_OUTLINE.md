# Project Report Outline (8 pages max)

Keep it tight — 8 pages including screenshots. Suggested page budget in brackets.

---

## 1. Title Page  [0.5 pg]
- Project title: *Deploying a Node.js Web Application on AWS Free Tier Using Docker & Kubernetes*
- Your name, roll number, course (Cloud Computing — BS CS), date, instructor.
- One-line summary and your public GitHub URL + live app URL (`http://<EC2_IP>:30080`).

## 2. Introduction  [1 pg]
*What problem does this solve? Why containers + Kubernetes?*
- The "works on my machine" problem: containers package the app **with** its runtime and
  dependencies so it runs identically anywhere.
- Why a **registry** (ECR): a central, versioned, access-controlled place to store images.
- Why **Kubernetes**: declarative deployment, self-healing (restarts failed pods via health
  probes), and horizontal scaling — demonstrated here on a single-node Minikube cluster.
- State the constraint up front: everything on **AWS Free Tier**, target cost **$0**.

## 3. Architecture Diagram  [1 pg]
Draw boxes + arrows (use draw.io / Excalidraw / PowerPoint). It should contain:
- **Developer laptop**: source code → `docker build` → image.
- Arrow "docker push" → **Amazon ECR** (private repo) in your AWS region.
- **One EC2 instance (t3.micro, Amazon Linux 2023)** inside a VPC public subnet, with an
  Internet Gateway and a Security Group (inbound 22 + 30080).
- Inside the EC2 box: **Docker** → **Minikube** (single Kubernetes node) → **Deployment**
  (1–2 **Pods** running your container) → **NodePort Service (30080)**.
- Arrow "docker pull + minikube image load" from ECR into the EC2 box.
- Arrow from the internet/browser → EC2 public IP : 30080 → (socat) → NodePort → Pod.
- Label the data flows and note "all within AWS Free Tier".

## 4. Step-by-Step Implementation  [2 pg]
Summarize the 9 phases (see README) in your own words, with the key command for each:
app → Docker build → ECR push → EC2 launch → install Docker/kubectl/Minikube + **swap** →
IAM role + `docker pull` + `minikube image load` → `kubectl apply` → `socat` expose → test →
scale → clean up. Reference your screenshots inline ("see Fig. 3").

## 5. Challenges Faced  [1 pg] — minimum 3 (these are real; adapt the wording)

**Challenge 1 — Minikube wouldn't start on t2.micro.**
Symptom: `Exiting due to RSRC_INSUFFICIENT_CORES: Docker has less than 2 CPUs available, but
Kubernetes requires at least 2`. Cause: t2.micro has only 1 vCPU and the Docker driver enforces a
hard 2-vCPU minimum that `--force` doesn't override. **Resolution:** switched to **t3.micro**
(2 vCPU, also Free-Tier eligible), which starts cleanly.

**Challenge 2 — Out-of-memory / slow, unstable cluster on 1 GB RAM.**
Symptom: pods stuck `Pending`/`CrashLoopBackOff`, the box freezing during `minikube start`.
Cause: Kubernetes control plane + the app exceed 1 GB. **Resolution:** added a **2 GB swap file**
and capped Minikube memory (`--memory=1800mb`) plus small pod resource requests
(`64Mi`). Cluster then stayed up.

**Challenge 3 — App not reachable at `EC2_PUBLIC_IP:30080` even though the pod was Running.**
Symptom: browser timed out; `kubectl get svc` showed the NodePort but nothing answered on the
host. Cause: with the Docker driver, the NodePort is published on Minikube's internal IP
(`192.168.49.2`), not the EC2 network interface; also the SG port was closed. **Resolution:**
opened TCP 30080 in the Security Group and ran a `socat` bridge from the host port to the Minikube
IP. (Bonus: also hit `ImagePullBackOff` until I switched to `minikube image load` +
`imagePullPolicy: IfNotPresent` so the cluster didn't try to authenticate to ECR.)

## 6. Cost Analysis  [0.5 pg]

| Component | Service / detail | Free-Tier allowance | This project's use | Cost |
|---|---|---|---|---|
| Compute | EC2 **t3.micro**, Amazon Linux 2023 | 750 h/mo for 12 mo (legacy) or credits (new accounts) | 1 instance, run only during dev + demo | **$0** |
| Public IPv4 | Auto-assigned public IP | 750 h/mo IPv4 with EC2 for 12 mo / credits | 1 IP while running | **$0** |
| Storage | EBS gp3 root volume | 30 GB for 12 mo | 8 GB | **$0** |
| Image registry | Amazon ECR (private) | 500 MB-mo for 12 mo / credits | ~150 MB image | **$0** |
| Orchestration | Minikube (open source) | Free software, runs on the EC2 you already have | 1 node | **$0** |
| Data transfer | EC2 data-out | Generous monthly egress allowance | a few MB | **$0** |
| Source control | GitHub public repo | Free | 1 repo | **$0** |
| **Total** | | | | **$0** |

Add one sentence on *why* it's $0: a single Free-Tier-eligible instance + one small ECR image +
free open-source Minikube, with everything terminated after the demo. (New-account note: usage is
covered by your $100–$200 Free-Plan credits, and the Free Plan can't be overcharged.)

## 7. Screenshots  [embed throughout] — minimum 6, suggested 8

1. **GitHub repo** file tree. *Caption:* "Public repo: Node.js app, Dockerfile, and Kubernetes manifests."
2. **ECR repository** showing the pushed image + tag + size. *Caption:* "Image in Amazon ECR (~150 MB, under the 500 MB free-tier limit)."
3. **EC2 instance** = Running, type t3.micro, with public IP. *Caption:* "Single t3.micro instance (Free Tier), Amazon Linux 2023."
4. **SSH terminal** with `minikube status` + `kubectl get nodes` Ready. *Caption:* "Single-node Minikube cluster on EC2."
5. **`kubectl get pods -o wide` + `kubectl get svc`.** *Caption:* "Deployed pod and NodePort service on 30080."
6. **Browser** at `EC2_PUBLIC_IP:30080` showing timestamp + pod ID + counter. *Caption:* "App reachable publicly via EC2 IP + NodePort."
7. **`/health`** JSON response (HTTP 200). *Caption:* "Health endpoint returning status ok."
8. **Scaling**: `kubectl get pods` with 2 pods + curl loop showing two hostnames. *Caption:* "Two pods serving traffic after scaling to 2 replicas."
9. *(optional)* **Billing/Free-Tier dashboard** at $0.00 or terminated resources. *Caption:* "Cost confirmed $0; resources terminated after demo."

## 8. Conclusion & Learnings  [0.5 pg]
- The full container lifecycle: build → registry → deploy → expose → scale → tear down.
- Kubernetes concepts you actually used: Deployment, Pod, NodePort Service, liveness/readiness
  probes, `replicas`/scaling, `imagePullPolicy`.
- Cloud-cost discipline: the IPv4 charge, the 30 GB EBS line, why you terminate (not just stop),
  and how the 2025 Free-Tier credit model protects you from surprise bills.
- One honest reflection: the real engineering was fitting Kubernetes onto a 1 GB / 2-vCPU box.
