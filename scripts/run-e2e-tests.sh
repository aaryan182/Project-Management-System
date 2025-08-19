#!/bin/bash

# E2E-lite Test Runner Script
# Runs both backend GraphQL contract tests and frontend interaction tests

set -e

echo "🧪 Running E2E-lite Tests for Project Management System"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "docker-compose.yml" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

# Parse command line arguments
BACKEND_ONLY=false
FRONTEND_ONLY=false
COVERAGE=false
VERBOSE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --backend-only)
            BACKEND_ONLY=true
            shift
            ;;
        --frontend-only)
            FRONTEND_ONLY=true
            shift
            ;;
        --coverage)
            COVERAGE=true
            shift
            ;;
        --verbose)
            VERBOSE=true
            shift
            ;;
        --help)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --backend-only    Run only backend GraphQL contract tests"
            echo "  --frontend-only   Run only frontend interaction tests"
            echo "  --coverage        Generate coverage reports"
            echo "  --verbose         Run tests with verbose output"
            echo "  --help            Show this help message"
            exit 0
            ;;
        *)
            print_error "Unknown option: $1"
            echo "Use --help for usage information"
            exit 1
            ;;
    esac
done

# Initialize test results
BACKEND_EXIT_CODE=0
FRONTEND_EXIT_CODE=0

# Backend Tests
if [ "$FRONTEND_ONLY" = false ]; then
    print_status "Running Backend GraphQL Contract Tests..."
    echo ""
    
    cd backend
    
    # Check if virtual environment exists
    if [ ! -d "venv" ]; then
        print_warning "Virtual environment not found. Creating one..."
        python -m venv venv
    fi
    
    # Activate virtual environment
    source venv/bin/activate 2>/dev/null || source venv/Scripts/activate 2>/dev/null
    
    # Install dependencies
    print_status "Installing/updating Python dependencies..."
    pip install -r requirements.txt > /dev/null
    
    # Run backend tests
    if [ "$COVERAGE" = true ]; then
        if [ "$VERBOSE" = true ]; then
            pytest --cov=core --cov-report=term-missing --cov-report=html -v
        else
            pytest --cov=core --cov-report=term-missing --cov-report=html
        fi
    else
        if [ "$VERBOSE" = true ]; then
            pytest -v
        else
            pytest
        fi
    fi
    
    BACKEND_EXIT_CODE=$?
    
    if [ $BACKEND_EXIT_CODE -eq 0 ]; then
        print_success "Backend tests passed!"
        if [ "$COVERAGE" = true ]; then
            print_status "Backend coverage report generated in backend/htmlcov/"
        fi
    else
        print_error "Backend tests failed!"
    fi
    
    cd ..
    echo ""
fi

# Frontend Tests
if [ "$BACKEND_ONLY" = false ]; then
    print_status "Running Frontend Interaction Tests..."
    echo ""
    
    cd frontend
    
    # Check if node_modules exists
    if [ ! -d "node_modules" ]; then
        print_warning "Node modules not found. Installing dependencies..."
        npm install
    fi
    
    # Run frontend tests
    if [ "$COVERAGE" = true ]; then
        if [ "$VERBOSE" = true ]; then
            npm run test:run -- --coverage --reporter=verbose
        else
            npm run test:run -- --coverage
        fi
    else
        if [ "$VERBOSE" = true ]; then
            npm run test:run -- --reporter=verbose
        else
            npm run test:run
        fi
    fi
    
    FRONTEND_EXIT_CODE=$?
    
    if [ $FRONTEND_EXIT_CODE -eq 0 ]; then
        print_success "Frontend tests passed!"
        if [ "$COVERAGE" = true ]; then
            print_status "Frontend coverage report generated in frontend/coverage/"
        fi
    else
        print_error "Frontend tests failed!"
    fi
    
    cd ..
    echo ""
fi

# Summary
echo "=================================================="
echo "🏁 Test Results Summary"
echo "=================================================="

if [ "$FRONTEND_ONLY" = false ]; then
    if [ $BACKEND_EXIT_CODE -eq 0 ]; then
        print_success "Backend GraphQL Contract Tests: PASSED"
    else
        print_error "Backend GraphQL Contract Tests: FAILED"
    fi
fi

if [ "$BACKEND_ONLY" = false ]; then
    if [ $FRONTEND_EXIT_CODE -eq 0 ]; then
        print_success "Frontend Interaction Tests: PASSED"
    else
        print_error "Frontend Interaction Tests: FAILED"
    fi
fi

# Overall result
OVERALL_EXIT_CODE=$((BACKEND_EXIT_CODE + FRONTEND_EXIT_CODE))

if [ $OVERALL_EXIT_CODE -eq 0 ]; then
    print_success "All E2E-lite tests passed! 🎉"
    echo ""
    echo "✅ GraphQL API contracts validated"
    echo "✅ User interaction flows tested"
    echo "✅ Error scenarios covered"
    echo "✅ Accessibility compliance verified"
    
    if [ "$COVERAGE" = true ]; then
        echo ""
        print_status "Coverage reports available:"
        if [ "$FRONTEND_ONLY" = false ]; then
            echo "  📊 Backend: backend/htmlcov/index.html"
        fi
        if [ "$BACKEND_ONLY" = false ]; then
            echo "  📊 Frontend: frontend/coverage/index.html"
        fi
    fi
else
    print_error "Some tests failed. Check the output above for details."
    echo ""
    echo "💡 Debugging tips:"
    echo "  - Run with --verbose for detailed output"
    echo "  - Check individual test files for specific failures"
    echo "  - Ensure all dependencies are installed"
    echo "  - Verify database and services are running for backend tests"
fi

echo ""
exit $OVERALL_EXIT_CODE
