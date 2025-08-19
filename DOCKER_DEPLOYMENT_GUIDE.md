# Docker Deployment Guide

This guide covers containerization, deployment, and common pitfalls for the Project Management System.

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [Architecture Overview](#architecture-overview)
3. [Development Setup](#development-setup)
4. [Production Deployment](#production-deployment)
5. [Database Migrations](#database-migrations)
6. [Static Files Management](#static-files-management)
7. [Environment Configuration](#environment-configuration)
8. [Common Pitfalls & Solutions](#common-pitfalls--solutions)
9. [Monitoring & Health Checks](#monitoring--health-checks)
10. [Troubleshooting](#troubleshooting)

## 🚀 Quick Start

### Development Environment

```bash
# Clone the repository
git clone <repository-url>
cd project-management

# Start all services
docker-compose up --build

# Access the application
# Frontend: http://localhost:3000
# Backend GraphQL: http://localhost:8000/graphql/
# Database: localhost:5432
```

### Production Environment

```bash
# Copy and configure production environment
cp env.prod.example .env.prod

# Edit .env.prod with your production values
nano .env.prod

# Start production services
docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

## 🏗️ Architecture Overview

### Container Structure

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Nginx Proxy   │    │    Frontend     │    │     Backend     │
│   (Production)  │◄───┤   React/Vite    │◄───┤  Django/GraphQL │
│                 │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                        │
                       ┌─────────────────┐    ┌─────────────────┐
                       │      Redis      │◄───┤   PostgreSQL    │
                       │   (Caching)     │    │   (Database)    │
                       └─────────────────┘    └─────────────────┘
```

### Multi-Stage Builds

Both frontend and backend use multi-stage Docker builds:

- **Development Stage**: Hot reloading, debugging tools, volume mounts
- **Production Stage**: Optimized builds, security hardening, minimal footprint

## 🛠️ Development Setup

### Services Configuration

| Service    | Port | Purpose                                  |
| ---------- | ---- | ---------------------------------------- |
| Frontend   | 3000 | React development server with hot reload |
| Backend    | 8000 | Django development server                |
| PostgreSQL | 5432 | Database (exposed for debugging)         |
| Redis      | 6379 | Caching (exposed for debugging)          |

### Volume Mounts

Development uses volume mounts for hot reloading:

```yaml
volumes:
  - ./backend:/app # Backend source code
  - ./frontend:/app # Frontend source code
  - /app/node_modules # Prevent node_modules override
  - /app/__pycache__ # Prevent Python cache override
```

### Environment Variables

Development environment variables are configured in `docker-compose.yml`:

- `DEBUG=True` - Django debug mode
- `CORS_ALLOWED_ORIGINS` - Frontend URL for CORS
- `ENABLE_MOCK_NOTIFICATIONS=True` - Mock notification provider

## 🚀 Production Deployment

### Production Features

- **Multi-stage builds** for optimized images
- **Non-root users** for security
- **Health checks** for all services
- **Nginx reverse proxy** with SSL support
- **Resource limits** and restart policies
- **Secure defaults** and hardened configuration

### SSL/HTTPS Setup

1. **Obtain SSL certificates** (Let's Encrypt recommended):

```bash
# Using certbot
certbot certonly --webroot -w /var/www/html -d yourdomain.com
```

2. **Update nginx configuration**:

```bash
# Uncomment HTTPS server block in nginx/conf.d/default.conf
# Add your SSL certificate paths
```

3. **Update environment variables**:

```bash
# In .env.prod
SECURE_SSL_REDIRECT=True
SECURE_PROXY_SSL_HEADER=HTTP_X_FORWARDED_PROTO,https
```

### Production Deployment Steps

1. **Prepare environment**:

```bash
cp env.prod.example .env.prod
# Edit .env.prod with production values
```

2. **Build and start services**:

```bash
docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

3. **Run migrations**:

```bash
docker-compose -f docker-compose.prod.yml exec backend python manage.py migrate
```

4. **Create superuser**:

```bash
docker-compose -f docker-compose.prod.yml exec backend python manage.py createsuperuser
```

## 🗄️ Database Migrations

### Development Migrations

```bash
# Create new migration
docker-compose exec backend python manage.py makemigrations

# Apply migrations
docker-compose exec backend python manage.py migrate

# Reset database (⚠️ DATA LOSS)
docker-compose down -v
docker-compose up --build
```

### Production Migrations

```bash
# Always backup first!
docker-compose -f docker-compose.prod.yml exec postgres pg_dump -U postgres project_management > backup.sql

# Apply migrations
docker-compose -f docker-compose.prod.yml exec backend python manage.py migrate

# Check migration status
docker-compose -f docker-compose.prod.yml exec backend python manage.py showmigrations
```

### Migration Best Practices

1. **Always backup** before migrations in production
2. **Test migrations** in staging environment first
3. **Use migration dependencies** for complex schema changes
4. **Consider downtime** for large table modifications
5. **Monitor performance** during migration

## 📁 Static Files Management

### Development vs Production

| Environment | Static Files      | Media Files       | Served By   |
| ----------- | ----------------- | ----------------- | ----------- |
| Development | Django dev server | Django dev server | Django      |
| Production  | Nginx             | Nginx             | Nginx proxy |

### Development Static Files

In development, Django serves static files directly:

```python
# settings/dev.py
STATIC_URL = '/static/'
STATICFILES_DIRS = [BASE_DIR / 'static']
```

### Production Static Files

Production uses `collectstatic` and Nginx:

```bash
# Collect static files
docker-compose -f docker-compose.prod.yml exec backend python manage.py collectstatic --noinput

# Files are served by Nginx at /static/
```

### Common Static Files Issues

1. **Missing collectstatic in production**:

```bash
# Solution: Run collectstatic
docker-compose -f docker-compose.prod.yml exec backend python manage.py collectstatic
```

2. **CORS issues with static files**:

```bash
# Solution: Add CORS headers in Nginx
add_header 'Access-Control-Allow-Origin' '*';
```

3. **Cache issues after deployment**:

```bash
# Solution: Use cache-busting or clear browser cache
# Django automatically adds version hashes to static files
```

## ⚙️ Environment Configuration

### Environment File Structure

```
project-management/
├── backend/env.example          # Backend development
├── frontend/env.example         # Frontend development
├── env.prod.example            # Production template
└── .env.prod                   # Your production config (not in git)
```

### Critical Environment Variables

#### Database

```bash
DB_NAME=project_management
DB_USER=postgres
DB_PASSWORD=strong-password-here
DATABASE_URL=postgresql://user:pass@host:5432/db
```

#### Security

```bash
SECRET_KEY=50-character-random-string
DEBUG=False
ALLOWED_HOSTS=yourdomain.com,api.yourdomain.com
```

#### CORS

```bash
CORS_ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
CORS_ALLOW_CREDENTIALS=True
```

## ⚠️ Common Pitfalls & Solutions

### 1. Database Connection Issues

**Problem**: Backend can't connect to database

**Symptoms**:

```
django.db.utils.OperationalError: could not connect to server
```

**Solutions**:

```bash
# Check if postgres is ready
docker-compose logs postgres

# Verify environment variables
docker-compose exec backend env | grep DB

# Check network connectivity
docker-compose exec backend nc -z postgres 5432
```

### 2. Frontend API Connection Issues

**Problem**: Frontend can't reach backend API

**Symptoms**:

- GraphQL errors in browser console
- Network errors in React app

**Solutions**:

```bash
# Check backend health
curl http://localhost:8000/graphql/

# Verify CORS configuration
docker-compose logs backend | grep CORS

# Check environment variables
docker-compose exec frontend env | grep VITE_GRAPHQL_ENDPOINT
```

### 3. Hot Reload Not Working

**Problem**: Code changes not reflected in containers

**Solutions**:

```bash
# Ensure volume mounts are correct
docker-compose config | grep volumes

# Check file permissions (especially on Windows)
ls -la ./backend ./frontend

# Restart with fresh build
docker-compose down && docker-compose up --build
```

### 4. Permission Denied Errors

**Problem**: Container processes can't write files

**Solutions**:

```bash
# Check user/group in container
docker-compose exec backend id

# Fix file ownership (Linux/Mac)
sudo chown -R $USER:$USER ./backend ./frontend

# Windows: Run Docker Desktop as administrator
```

### 5. Out of Memory Errors

**Problem**: Containers crashing due to memory limits

**Solutions**:

```bash
# Check container resource usage
docker stats

# Increase Docker Desktop memory limits
# Add memory limits to docker-compose.yml:
deploy:
  resources:
    limits:
      memory: 1G
```

### 6. Port Already in Use

**Problem**: Cannot start services due to port conflicts

**Solutions**:

```bash
# Find process using port
lsof -i :3000  # or :8000, :5432

# Change ports in docker-compose.yml
ports:
  - "3001:3000"  # Use different host port

# Stop conflicting services
sudo systemctl stop postgresql  # if local postgres running
```

### 7. SSL/HTTPS Issues in Production

**Problem**: Mixed content errors, SSL certificate issues

**Solutions**:

```bash
# Verify SSL certificate
openssl x509 -in /path/to/cert.pem -text -noout

# Check Nginx SSL configuration
docker-compose -f docker-compose.prod.yml exec nginx nginx -t

# Update Django security settings
SECURE_SSL_REDIRECT=True
SECURE_PROXY_SSL_HEADER=HTTP_X_FORWARDED_PROTO,https
```

## 🔍 Monitoring & Health Checks

### Health Check Endpoints

| Service    | Endpoint                         | Purpose               |
| ---------- | -------------------------------- | --------------------- |
| Frontend   | `http://localhost:3000/`         | React app loading     |
| Backend    | `http://localhost:8000/graphql/` | GraphQL API           |
| PostgreSQL | `pg_isready`                     | Database connectivity |
| Redis      | `redis-cli ping`                 | Cache connectivity    |
| Nginx      | `http://localhost/health`        | Reverse proxy         |

### Monitoring Commands

```bash
# Check all container health
docker-compose ps

# View health check logs
docker inspect <container_name> | jq '.[0].State.Health'

# Monitor resource usage
docker stats

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Production Monitoring

```bash
# Check service status
docker-compose -f docker-compose.prod.yml ps

# Monitor logs
docker-compose -f docker-compose.prod.yml logs -f --tail=100

# Check Nginx access logs
docker-compose -f docker-compose.prod.yml exec nginx tail -f /var/log/nginx/access.log
```

## 🔧 Troubleshooting

### Debug Container Issues

```bash
# Enter container shell
docker-compose exec backend bash
docker-compose exec frontend sh

# Check container logs
docker-compose logs -f backend

# Inspect container configuration
docker inspect project_management_backend

# View Docker networks
docker network ls
docker network inspect project_management_project_management_network
```

### Performance Issues

```bash
# Check resource usage
docker stats

# Analyze slow queries (PostgreSQL)
docker-compose exec postgres psql -U postgres -d project_management -c "
SELECT query, mean_time, calls
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;"

# Monitor Redis performance
docker-compose exec redis redis-cli --latency-history
```

### Data Recovery

```bash
# Backup database
docker-compose exec postgres pg_dump -U postgres project_management > backup.sql

# Restore database
docker-compose exec -T postgres psql -U postgres project_management < backup.sql

# Backup volumes
docker run --rm -v project_management_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres_backup.tar.gz /data
```

## 📚 Additional Resources

- [Django Deployment Checklist](https://docs.djangoproject.com/en/4.2/howto/deployment/checklist/)
- [Docker Security Best Practices](https://docs.docker.com/develop/security-best-practices/)
- [Nginx Configuration Guide](https://nginx.org/en/docs/)
- [PostgreSQL Docker Guide](https://hub.docker.com/_/postgres)

## 🆘 Getting Help

If you encounter issues not covered in this guide:

1. Check container logs: `docker-compose logs <service_name>`
2. Verify environment variables: `docker-compose config`
3. Test network connectivity: `docker-compose exec <service> ping <other_service>`
4. Review Docker Compose configuration: `docker-compose config`
5. Check system resources: `docker system df` and `docker stats`

---

**Note**: This guide assumes Docker and Docker Compose are properly installed and configured on your system.
