#!/bin/bash
# Bash script to install k6 on Linux/Mac

echo "Installing k6..."

# Detect OS
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux installation
    if command -v apt-get &> /dev/null; then
        echo "Installing k6 using apt (Debian/Ubuntu)..."
        sudo gpg -k
        sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D6B
        echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
        sudo apt-get update
        sudo apt-get install k6
    elif command -v yum &> /dev/null; then
        echo "Installing k6 using yum (RHEL/CentOS)..."
        sudo yum install https://dl.k6.io/rpm/repo.rpm
        sudo yum install k6
    elif command -v brew &> /dev/null; then
        echo "Installing k6 using Homebrew..."
        brew install k6
    else
        echo "Please install k6 manually from: https://k6.io/docs/getting-started/installation/"
        exit 1
    fi
elif [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS installation
    if command -v brew &> /dev/null; then
        echo "Installing k6 using Homebrew..."
        brew install k6
    else
        echo "Please install Homebrew first, or download k6 manually from: https://k6.io/docs/getting-started/installation/"
        exit 1
    fi
else
    echo "Unsupported OS. Please install k6 manually from: https://k6.io/docs/getting-started/installation/"
    exit 1
fi

# Verify installation
echo ""
echo "Verifying installation..."
if command -v k6 &> /dev/null; then
    k6 version
    echo "k6 installed successfully!"
else
    echo "k6 installation failed."
    exit 1
fi

