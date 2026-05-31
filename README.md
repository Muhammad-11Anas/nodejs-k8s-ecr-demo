# Node.js on Kubernetes — Docker + Amazon ECR + Minikube on EC2 (AWS Free Tier)

A simple Node.js (Express) web app, containerized with Docker, stored in Amazon ECR, and
deployed to a single-node Kubernetes cluster (Minikube) running on **one** EC2 instance.
The app shows a live timestamp, the pod/container hostname, and an in-memory visitor counter,
and exposes a `/health` endpoint. Reachable publicly via the EC2 public IP + a NodePort.

> **Cloud Computing (BS CS) — individual project. Goal: stay at $0.**

---

## ⚠️ Read this first — three things the assignment brief gets wrong in 2026

1. **AWS Free Tier changed on 15 July 2025.** Accounts created **after** that date get a
   **credit-based "Free Plan"** (≈$100, up to $200 after onboarding tasks) that expires after
   **6 months or when credits run out**. There is no separate "750 free EC2 hours" line — EC2
   usage simply draws down your credits. The upside: on the **Free Plan you cannot be charged
   real money** — if credits hit zero the account just stops. Accounts created **before**
   15 July 2025 are still on the legacy **12-month / 750-hours-per-month** model.
   *Either way, this project costs only a few dollars of usage; terminate everything when done.*

2. **t2.micro cannot run Minikube with the Docker driver.** Minikube hard-requires **≥2 vCPUs**,
   and `--force` does **not** bypass that check for the Docker driver. t2.micro has **1 vCPU**.
   **Use `t3.micro` instead** — it has **2 vCPUs**, 1 GB RAM, and is also Free-Tier eligible
   (it is the designated free instance in regions where t2.micro isn't offered).
   *(If you are forced to use t2.micro, see "Plan B" at the bottom — the `none` driver.)*

3. **`node:18-alpine` is End-of-Life** (since 2025-04-30). This repo uses `node:22-alpine`
   (current LTS). Change one line in the `Dockerfile` if your rubric demands 18.

---

## Repo structure

```
nodejs-k8s-ecr-demo/
├── server.js              # the app
├── package.json
├── Dockerfile             # node:22-alpine, non-root
├── .dockerignore
├── .gitignore             # excludes your *.pem key!
├── README.md              # this file
├── k8s/
│   ├── deployment.yaml    # 1 replica, /health probes, ECR image
│   └── service.yaml       # NodePort 30080
└── docs/
    ├── REPORT_OUTLINE.md  # 8-page PDF report structure
    └── VIDEO_SCRIPT.md    # 5-minute demo script
```

Set these once; they're reused throughout. **Pick a region close to you** (e.g. `ap-south-1`
Mumbai for South Asia). Run on your laptop after `aws configure`:

```bash
export AWS_REGION=ap-south-1
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export ECR=${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com
export REPO=nodejs-k8s-demo
export IMAGE=${ECR}/${REPO}:v1
echo "$IMAGE"
```

---

## Phase 1 — Run the app locally

```bash
npm install
npm start
# open http://localhost:3000  and  http://localhost:3000/health
```

---

## Phase 2 — Containerize with Docker (on your laptop)

```bash
# Build
docker build -t ${REPO}:v1 .

# Run and test (maps host 3000 -> container 3000)
docker run --rm -p 3000:3000 ${REPO}:v1
# in another terminal:
curl -s http://localhost:3000/health
# Ctrl+C to stop

# Check the image size (alpine + node + express is usually 130-180 MB)
docker images ${REPO}
```

---

## Phase 3 — Push the image to Amazon ECR

```bash
# 1) Create a PRIVATE repository (one-time)
aws ecr create-repository \
  --repository-name ${REPO} \
  --region ${AWS_REGION} \
  --image-scanning-configuration scanOnPush=true

# 2) Authenticate Docker to your ECR registry
aws ecr get-login-password --region ${AWS_REGION} \
  | docker login --username AWS --password-stdin ${ECR}

# 3) Tag the local image with the full ECR URI
docker tag ${REPO}:v1 ${IMAGE}

# 4) Push
docker push ${IMAGE}

# verify
aws ecr list-images --repository-name ${REPO} --region ${AWS_REGION}
```

**Free-Tier note:** private ECR free tier = **500 MB-month for 12 months** (new legacy accounts)
or drawn from credits (post-July-2025 accounts). One alpine image (~150 MB) with a tag or two
stays well under 500 MB. **Don't push many versions** — delete old tags, or use a lifecycle
policy. A public ECR repo (50 GB always free) is an alternative if you want zero storage worry.

---

## Phase 4 — Launch the EC2 instance (Free Tier)

In the AWS Console → **EC2 → Launch instance**:

| Setting | Choose | Why / Free-Tier note |
|---|---|---|
| Name | `cloud-project` | — |
| AMI | **Amazon Linux 2023** | Free-Tier eligible (look for the green label). |
| Instance type | **t3.micro** (2 vCPU, 1 GB) | Clears Minikube's 2-vCPU minimum. See cost note below. |
| Key pair | Create new → **RSA**, `.pem` | You SSH in with this. Save it; you can't re-download it. |
| Storage | **8 GB gp3** (default) | Free Tier covers **30 GB** total. **Do NOT raise above 30 GB.** |
| Auto-assign public IP | **Enable** | Needed to reach the app. Covered by the 750h IPv4 free allowance / credits. |
| Detailed monitoring | **Off** | Detailed monitoring costs money; basic is free. |
| Elastic IP | **Do NOT allocate one** | An EIP is an extra public IPv4 = extra charge, and idle EIPs are billed. |

**Cost note on t3.micro:** On a **new (post-July-2025) account**, t3.micro draws from your
$100–$200 credits — a few dollars for the whole project, and you can't be overcharged on the
Free Plan. On a **legacy account**, t3.micro is free *only* if it's the designated free
instance in your region (the console shows a "Free tier eligible" tag on the instance type).
Where only t2.micro is free, t3.micro costs ≈$0.0104/hr (≈ a few dollars if you terminate
promptly). The truly-$0-guaranteed path is a new account on the Free Plan.

### Security group (inbound rules)

| Type | Port | Source | Purpose |
|---|---|---|---|
| SSH | 22 | **My IP** | Admin access (don't use 0.0.0.0/0). |
| Custom TCP | **30080** | 0.0.0.0/0 | The NodePort, so anyone (your grader) can open the app. |

> Opening just `30080` is tighter than opening the whole `30000-32767` range. Our
> `service.yaml` pins `nodePort: 30080`, so one rule is enough.

### SSH in

```bash
chmod 400 cloud-project.pem
ssh -i cloud-project.pem ec2-user@<EC2_PUBLIC_IP>
```

---

## Phase 5 — Install Docker, kubectl, Minikube on EC2 (+ swap)

Run these **on the EC2 instance**.

```bash
# --- Docker ---
sudo dnf update -y
sudo dnf install -y docker
sudo systemctl enable --now docker
sudo usermod -aG docker ec2-user
newgrp docker          # apply the docker group now (or log out & back in)
docker version

# --- kubectl (latest stable) ---
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
chmod +x kubectl && sudo mv kubectl /usr/local/bin/
kubectl version --client

# --- Minikube (latest) ---
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube
rm minikube-linux-amd64
minikube version
```

### Add swap — this is the #1 fix for the 1 GB memory crunch

t3.micro has only 1 GB RAM; AL2023 auto-enables zram swap only for instances **under 800 MB**,
so on a 1 GB box you must add swap yourself or Minikube/Kubernetes will be killed by the OOM killer.

```bash
sudo dd if=/dev/zero of=/swapfile bs=1M count=2048      # 2 GB swap file
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab   # persist across reboots
free -h                                                  # confirm Swap: 2.0Gi
```

### Start Minikube (Docker driver)

```bash
minikube start --driver=docker --cpus=2 --memory=1800mb
```

- `--cpus=2` is legitimate on t3.micro (it really has 2 vCPUs).
- You'll see a warning like *"requested memory… does not leave room for system overhead"* —
  **that's expected and safe here** because we added swap. If Minikube refuses outright,
  re-run with `--force` appended.
- First start downloads ~400 MB and can take **3–6 minutes** on this small box. Be patient.

```bash
minikube status
kubectl get nodes      # should show one Ready node
```

> **Version note:** recent Minikube (v1.39+) defaults to the **containerd** runtime inside the
> node. Everything below (including `minikube image load`) works the same regardless of runtime.

---

## Phase 6 — Get the ECR image into Minikube

**Auth method — use an IAM role (simplest *safe* option).** Don't put long-lived access keys on
the instance. Instead:

1. AWS Console → **IAM → Roles → Create role** → trusted entity **AWS service → EC2**.
2. Attach the managed policy **`AmazonEC2ContainerRegistryReadOnly`**.
3. Name it e.g. `ec2-ecr-read`, create it.
4. EC2 Console → select your instance → **Actions → Security → Modify IAM role** → attach
   `ec2-ecr-read`.

The instance now gets temporary ECR credentials automatically — no keys to manage, nothing to leak.
*(Fallback: `aws configure` with an IAM user's access key works too, but it stores a long-lived
secret on disk — less safe. Prefer the role.)*

Then, **on the EC2 instance**, set the same env vars and pull + load:

```bash
export AWS_REGION=ap-south-1
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export ECR=${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com
export REPO=nodejs-k8s-demo
export IMAGE=${ECR}/${REPO}:v1

# 1) authenticate the host's Docker to ECR
aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${ECR}

# 2) pull the image onto the EC2 host
docker pull ${IMAGE}

# 3) load it INTO Minikube's runtime (this is the key step — the cluster has no ECR creds)
minikube image load ${IMAGE}

# 4) confirm it's inside Minikube
minikube image ls | grep ${REPO}
```

> **Why this approach?** With the Docker driver, the Kubernetes node is its own container with a
> separate image store. Pulling on the host alone isn't enough. `minikube image load` copies the
> image into the node, and `imagePullPolicy: IfNotPresent` tells Kubernetes to use it instead of
> pulling from ECR. This sidesteps the ECR token (which expires every 12 h) entirely.

---

## Phase 7 — Deploy to Kubernetes

Point the deployment at your real image, then apply:

```bash
# put your real ECR URI into the manifest
sed -i "s#<ACCOUNT_ID>.dkr.ecr.<REGION>.amazonaws.com/nodejs-k8s-demo:v1#${IMAGE}#g" k8s/deployment.yaml

kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml

# verify
kubectl get pods -o wide
kubectl get svc nodejs-app
kubectl describe deployment nodejs-app
kubectl logs deploy/nodejs-app
```

Wait until the pod is `Running` and `READY 1/1`.

### Expose the NodePort on the public IP (Docker-driver bridge)

With the Docker driver, the NodePort is published on Minikube's internal IP, not on the EC2
host's interface. Bridge it with `socat`:

```bash
sudo dnf install -y socat
MINIKUBE_IP=$(minikube ip)                 # e.g. 192.168.49.2
nohup socat TCP-LISTEN:30080,fork,reuseaddr TCP:${MINIKUBE_IP}:30080 \
  > /tmp/socat-30080.log 2>&1 &

# test locally on the box
curl -s http://localhost:30080/health
```

Now browse to **`http://<EC2_PUBLIC_IP>:30080`** from your laptop.

> Simpler-but-limited alternative: `kubectl port-forward --address 0.0.0.0 svc/nodejs-app 30080:80`.
> It works, but forwards to a single pod (no load-balancing), so it can't show the scaling demo well.

---

## Phase 8 — Testing & verification

```bash
# App page (refresh in browser: timestamp changes, counter increments)
curl -s http://<EC2_PUBLIC_IP>:30080 | head

# Health endpoint -> HTTP 200 JSON
curl -i http://<EC2_PUBLIC_IP>:30080/health
```

### Scaling demo

```bash
kubectl scale deployment nodejs-app --replicas=2
kubectl get pods -o wide          # two pods, two names

# Each curl is a NEW connection, so kube-proxy load-balances across both pods.
# (A browser reuses one keep-alive connection, so it tends to stick to one pod —
#  use curl to clearly show BOTH hostnames.)
for i in $(seq 1 10); do
  curl -s http://localhost:30080/health | grep -o '"hostname":"[^"]*"'
done

# Scale back to 1 after the demo (2 pods + control plane is tight on 1 GB)
kubectl scale deployment nodejs-app --replicas=1
```

---

## Phase 9 — Clean up (do this to stay at $0)

**Order matters.** First on the EC2 box:

```bash
minikube delete            # removes the cluster + its containers/images
pkill socat || true
```

Then from your laptop (or the console):

```bash
# 1) Terminate the instance — stops instance-hours AND the public IPv4 charge.
aws ec2 terminate-instances --instance-ids <i-xxxxxxxx> --region ${AWS_REGION}

# 2) Delete the ECR repo and all its images.
aws ecr delete-repository --repository-name ${REPO} --force --region ${AWS_REGION}

# 3) Release any Elastic IP you allocated (you shouldn't have any — but check).
aws ec2 describe-addresses --region ${AWS_REGION}
# aws ec2 release-address --allocation-id <eipalloc-xxxx> --region ${AWS_REGION}

# 4) Check for orphaned (unattached) EBS volumes. The root volume normally auto-deletes
#    on termination, but verify nothing is left "available".
aws ec2 describe-volumes --filters Name=status,Values=available --region ${AWS_REGION}
# aws ec2 delete-volume --volume-id <vol-xxxx> --region ${AWS_REGION}
```

**Free-Tier traps recap:**
- **Public IPv4**: now $0.005/hr (~$3.6/mo) even when attached. One running instance with one IP
  is inside the 750h/mo IPv4 allowance (legacy) or a couple dollars of credits (new accounts).
  **Terminate** to stop it (a *stopped* instance releases its public IP, but its EBS volume lingers).
- **EBS > 30 GB**, a **second instance**, a **NAT gateway**, or an **idle Elastic IP** are the
  usual surprise charges. This project needs none of them.

---

## Plan B — strictly must use t2.micro? Use the `none` driver

t2.micro (1 vCPU) can't run the Docker driver. The `none` driver runs Kubernetes directly on the
host (lighter on RAM, and the NodePort lands on the host IP so you don't need socat), and `--force`
*does* bypass its CPU check. It needs a couple of extra packages and `cri-dockerd`:

```bash
sudo dnf install -y conntrack socat
# install cri-dockerd (required since Kubernetes removed dockershim):
#   grab the latest release for amd64 from https://github.com/Mirantis/cri-dockerd/releases
#   install the rpm, then: sudo systemctl enable --now cri-docker
sudo minikube start --driver=none --force --extra-config=kubeadm.skip-phases=preflight
sudo chown -R $USER $HOME/.kube $HOME/.minikube   # so kubectl works without sudo
```
With the `none` driver, `kubectl get svc` shows the NodePort directly on the host — just open
`30080` in the SG and browse to `http://<EC2_PUBLIC_IP>:30080`. (Skip the `socat` step.)
