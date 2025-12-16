# Heptalink ERP - Docker Setup

## 🚀 Quick Start

### Production Mode
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Development Mode (with hot-reload)
```bash
# Build and start with hot-reload
docker-compose -f docker-compose.dev.yml up

# Or in detached mode
docker-compose -f docker-compose.dev.yml up -d
```

## 📋 Services

### Backend Services (Port 5000-5008)
- **5000**: Flask Main Backend (Personnel)
- **5001**: Accounting API
- **5002**: Inventory API
- **5003**: Sales API
- **5004**: Quality API
- **5005**: Maintenance API
- **5006**: Auth/Admin API
- **5007**: Procurement API
- **5008**: Projects API

### Frontend (Port 3000)
- Next.js application
- Connects to all backend services

## 🛠️ Common Commands

```bash
# Rebuild after code changes (production)
docker-compose up -d --build

# View logs for specific service
docker-compose logs -f backend
docker-compose logs -f frontend

# Execute command in container
docker-compose exec backend python -c "from create_admin import create_admin; create_admin()"

# Remove all containers and volumes
docker-compose down -v

# Check service status
docker-compose ps
```

## 🔧 Environment Variables

Edit `.env` file to configure:
- JWT_SECRET
- Database paths
- Service ports
- API URLs

## 📦 Volumes

- `backend-data`: Persists SQLite databases and uploaded files

## 🌐 Access Points

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Docs**: 
  - http://localhost:5001/docs (Accounting)
  - http://localhost:5002/docs (Inventory)
  - http://localhost:5003/docs (Sales)
  - http://localhost:5006/docs (Auth)

## 🐛 Troubleshooting

### Container won't start
```bash
# Check logs
docker-compose logs backend

# Rebuild from scratch
docker-compose down -v
docker-compose build --no-cache
docker-compose up
```

### Database issues
```bash
# Access backend container
docker-compose exec backend bash

# Create admin user
python create_admin.py
```

### Port conflicts
```bash
# Check what's using the port
netstat -ano | findstr :5000

# Stop existing services
docker-compose down
```

## 📝 Notes

- Development mode (`docker-compose.dev.yml`) includes hot-reload
- Production mode uses optimized builds
- All databases are stored in Docker volumes for persistence
- First run may take longer due to image building
