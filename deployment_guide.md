# Productivity Suite — Deployment Guide

This guide describes how to deploy the Productivity Suite corporate intranet workflow system in production. Since the Express backend has been configured to serve the React frontend assets, the entire suite runs as a single service on a single port (default: `5000`).

---

## 📋 System Requirements
- **Node.js**: 18.x or higher (if running on host machine)
- **MongoDB**: 5.x/6.x (local instance or MongoDB Atlas cluster)
- **Memory**: Minimum 512MB RAM (1GB recommended for build processes)

---

## 🔒 Environment Variables (`.env`)
Create a production `.env` file in the deployment target (or configure these variables directly in your PaaS settings):

| Variable | Description | Example / Recommended Value |
| :--- | :--- | :--- |
| `PORT` | Port for the backend server | `5000` |
| `MONGO_URI` | MongoDB Connection URI | `mongodb+srv://user:pass@cluster.mongodb.net/db_name` |
| `JWT_SECRET` | Secret key used to sign JWTs | *A long, randomly generated secret key* |
| `JWT_EXPIRES_IN` | Token expiration duration | `8h` |
| `CLIENT_URL` | CORS Allowed Origins | `*` (or your production domain `https://intranet.company.com`) |
| `NODE_ENV` | Runtime environment mode | `production` |

---

## 🚀 Option 1: Containerized Deployment (Docker Compose)
This is the recommended approach for cloud VMs (AWS, DigitalOcean, Google Cloud, Azure) as it configures both MongoDB and the application in isolated containers with data persistence automatically.

### Step 1: Install Docker and Docker Compose
Ensure Docker is installed on your host machine.

### Step 2: Build and Run
From the root directory, run:
```bash
docker-compose up -d --build
```
This command builds the multi-stage image, mounts database and upload storage, and starts both services in background daemon mode.

### Step 3: Seed Database (Optional)
If you want to pre-populate users and sample documents:
```bash
docker exec -it productivity-app npm run seed
```

---

## 🌐 Option 2: Cloud PaaS Deployment (Render / Heroku)
Because the project has a root-level `package.json` with orchestration scripts, you can deploy it directly to platforms like Render or Heroku.

### Render Setup
1. Create a new **Web Service** on Render and link your repository.
2. Select **Node** environment.
3. Configure settings:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
4. Add your **Environment Variables** in the service settings (`MONGO_URI`, `JWT_SECRET`, etc.).
5. Render will automatically install backend/frontend dependencies, build the frontend, and run the server.

### Heroku Setup
1. Create a new app on Heroku.
2. Add a MongoDB provider (e.g. MongoAtlas integration) or copy your Atlas connection string to `MONGO_URI`.
3. Set your environment variables in **Config Vars**.
4. Deploy the repository. Heroku will run the `build` script in root `package.json` automatically, and then run `npm start` according to the default Procfile (if present) or root package.json.

---

## 💻 Option 3: VPS / Linux Server (PM2 & Nginx)
For deployment directly on a Linux VPS (Ubuntu/Debian) using PM2 process manager and Nginx as a reverse proxy.

### Step 1: Install Node.js, PM2, and Nginx
```bash
# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs nginx

# Install PM2 globally
sudo npm install -g pm2
```

### Step 2: Clone & Build
```bash
git clone <your-repo-url> /var/www/productivity-suite
cd /var/www/productivity-suite

# Install all dependencies and build the React frontend
npm run build
```

### Step 3: Run the Application with PM2
Create a production `.env` file in the `/var/www/productivity-suite/backend` folder, then start backend process:
```bash
cd backend
pm2 start src/server.js --name "productivity-suite" --env NODE_ENV=production
pm2 save
pm2 startup
```

### Step 4: Configure Nginx Reverse Proxy
Create or edit `/etc/nginx/sites-available/default`:
```nginx
server {
    listen 80;
    server_name your_domain_or_ip;

    # Backend API and Socket.io endpoints
    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
Test and reload Nginx:
```bash
sudo nginx -t
sudo systemctl reload nginx
```
