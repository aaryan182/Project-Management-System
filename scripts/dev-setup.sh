#!/bin/bash

# Development Setup Script for Project Management System
# This script sets up the development environment with Docker

set -e  # Exit on any error

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Project Management System - Development Setup${NC}"
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running. Please start Docker and try again.${NC}"
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ docker-compose is not installed. Please install docker-compose and try again.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Docker is running${NC}"

# Create environment files if they don't exist
if [ ! -f backend/.env ]; then
    cp backend/env.example backend/.env
    echo -e "${GREEN}✅ Created backend/.env from example${NC}"
else
    echo -e "${YELLOW}⚠️  backend/.env already exists${NC}"
fi

if [ ! -f frontend/.env ]; then
    cp frontend/env.example frontend/.env
    echo -e "${GREEN}✅ Created frontend/.env from example${NC}"
else
    echo -e "${YELLOW}⚠️  frontend/.env already exists${NC}"
fi

# Stop any running containers
echo -e "${YELLOW}🛑 Stopping any running containers...${NC}"
docker-compose down > /dev/null 2>&1 || true

# Build and start services
echo -e "${GREEN}🏗️  Building and starting services...${NC}"
docker-compose up -d --build

# Wait for services to be ready
echo -e "${YELLOW}⏳ Waiting for services to start...${NC}"
sleep 5

# Check if backend is ready
echo -e "${YELLOW}🔍 Checking backend health...${NC}"
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if curl -s http://localhost:8000/healthz/ > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend is ready${NC}"
        break
    fi
    attempt=$((attempt + 1))
    sleep 2
    echo -n "."
done

if [ $attempt -eq $max_attempts ]; then
    echo -e "${RED}❌ Backend failed to start within timeout${NC}"
    echo -e "${YELLOW}📋 Backend logs:${NC}"
    docker-compose logs backend
    exit 1
fi

# Run database migrations
echo -e "${GREEN}🗄️  Running database migrations...${NC}"
docker-compose exec -T backend python manage.py migrate

# Check if frontend is ready
echo -e "${YELLOW}🔍 Checking frontend health...${NC}"
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if curl -s http://localhost:3000/ > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Frontend is ready${NC}"
        break
    fi
    attempt=$((attempt + 1))
    sleep 2
    echo -n "."
done

if [ $attempt -eq $max_attempts ]; then
    echo -e "${RED}❌ Frontend failed to start within timeout${NC}"
    echo -e "${YELLOW}📋 Frontend logs:${NC}"
    docker-compose logs frontend
    exit 1
fi

# Show final status
echo ""
echo -e "${GREEN}🎉 Development environment is ready!${NC}"
echo ""
echo -e "${GREEN}📋 Services:${NC}"
echo -e "  🌐 Frontend:     http://localhost:3000"
echo -e "  🚀 Backend API:  http://localhost:8000/graphql/"
echo -e "  🗄️  Database:     localhost:5432 (project_management)"
echo -e "  📦 Redis:        localhost:6379"
echo ""
echo -e "${GREEN}🛠️  Useful commands:${NC}"
echo -e "  make dev-logs     # View all logs"
echo -e "  make shell-backend # Access backend shell"
echo -e "  make migrate      # Run migrations"
echo -e "  make superuser    # Create Django superuser"
echo -e "  make health       # Check service health"
echo -e "  make dev-stop     # Stop all services"
echo ""
echo -e "${YELLOW}💡 Tip: Run 'make help' to see all available commands${NC}"
