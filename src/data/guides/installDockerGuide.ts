export type OsInstallId =
  | 'windows-wsl2'
  | 'macos-apple-silicon'
  | 'macos-intel'
  | 'ubuntu'
  | 'debian'
  | 'fedora'
  | 'rhel';

export interface OsInstallPath {
  id: OsInstallId;
  label: string;
  shortLabel: string;
  prerequisites: string[];
  installCode: string;
  installFilename: string;
  configureNotes: string;
  startCommand: string;
  verifyCommand: string;
  helloWorldOutput: string;
  troubleshooting: { symptom: string; fix: string }[];
}

export const DOCKER_OS_INSTALL_PATHS: OsInstallPath[] = [
  {
    id: 'windows-wsl2',
    label: 'Windows 10/11 (WSL2 + Docker Desktop)',
    shortLabel: 'Windows WSL2',
    prerequisites: [
      'Windows 10 64-bit version 21H2+ or Windows 11 with hardware virtualization enabled in BIOS/UEFI',
      'WSL 2 installed (`wsl --install` in an elevated PowerShell prompt)',
      'Minimum 4 GB system RAM recommended',
    ],
    installFilename: 'windows-wsl2-setup.ps1',
    installCode: `# 1. In PowerShell (Run as Administrator), install or update WSL 2
wsl --install
wsl --update

# 2. Install Docker Desktop via winget (or download installer from docs.docker.com)
winget install -e --id Docker.DockerDesktop

# 3. After reboot/sign-in, enable WSL Integration in Docker Desktop:
#    Settings -> Resources -> WSL Integration -> Enable for Ubuntu`,
    configureNotes:
      'Store Linux project code inside your WSL 2 filesystem (such as ~/projects/my-app) instead of /mnt/c/ so file watches and npm/pip installs run at near-native Linux speed.',
    startCommand:
      'Launch Docker Desktop from the Start Menu and wait until the bottom status bar shows Engine running.',
    verifyCommand: 'docker version && docker compose version',
    helloWorldOutput: `Hello from Docker!
This message shows that your installation appears to be working correctly.`,
    troubleshooting: [
      {
        symptom: 'WSL 2 installation is incomplete / Virtual Machine Platform disabled',
        fix: 'Run `wsl --update` in an elevated terminal and verify CPU virtualization (VT-x / AMD-V) is enabled in motherboard BIOS.',
      },
      {
        symptom: 'docker: Cannot connect to the Docker daemon inside Ubuntu WSL terminal',
        fix: 'Open Docker Desktop -> Settings -> Resources -> WSL Integration and toggle your Linux distro ON.',
      },
    ],
  },
  {
    id: 'macos-apple-silicon',
    label: 'macOS Apple Silicon (M1 / M2 / M3 / M4)',
    shortLabel: 'macOS arm64',
    prerequisites: [
      'Supported macOS version (Sonoma, Sequoia, or current official Docker Desktop release)',
      'Apple Silicon arm64 chip with at least 4 GB RAM',
      'Optional Rosetta 2 (`softwareupdate --install-rosetta`) if you plan to run legacy amd64-only images',
    ],
    installFilename: 'macos-arm64-install.sh',
    installCode: `# Install Docker Desktop for Apple Silicon via Homebrew Cask
# (Or download Docker.dmg -> "Mac with Apple chip" from docker.com)
brew install --cask docker

# Optional: install Rosetta 2 for x86_64 emulation via Apple Virtualization
softwareupdate --install-rosetta --agree-to-license`,
    configureNotes:
      'In Docker Desktop -> Settings -> General, keep "Use Virtualization framework" and VirtioFS enabled for crisp macOS bind-mount speed.',
    startCommand: 'Open /Applications/Docker.app, accept permissions, and wait for the daemon status indicator.',
    verifyCommand: 'docker version && docker info --format "{{.Architecture}}"',
    helloWorldOutput: `aarch64
Hello from Docker!
This message shows that your installation appears to be working correctly.`,
    troubleshooting: [
      {
        symptom: 'The requested image platform (linux/amd64) does not match the detected host platform (linux/arm64/v8)',
        fix: 'Pass `--platform linux/amd64` on `docker run` / `docker buildx build`, or use multi-architecture images.',
      },
      {
        symptom: 'Slow bind mounts for large node_modules repositories',
        fix: 'Enable VirtioFS in Settings -> General -> File sharing implementation, or use Compose watch.',
      },
    ],
  },
  {
    id: 'macos-intel',
    label: 'macOS Intel (x86_64)',
    shortLabel: 'macOS Intel',
    prerequisites: [
      'Intel Mac running a supported macOS release with at least 4 GB RAM',
      'VirtualBox older than 4.3.30 uninstalled to prevent kernel hypervisor conflicts',
    ],
    installFilename: 'macos-intel-install.sh',
    installCode: `# Install Docker Desktop for Intel Macs via Homebrew Cask
# (Or download Docker.dmg -> "Mac with Intel chip" from docs.docker.com)
brew install --cask docker

# Open Docker.app from Applications to complete privileged helper setup
open -a Docker`,
    configureNotes:
      'Allocate explicit CPU and memory budgets in Docker Desktop -> Settings -> Resources so builds do not exhaust host memory.',
    startCommand: 'Launch /Applications/Docker.app and approve the networking helper prompt.',
    verifyCommand: 'docker version && docker info --format "{{.Architecture}}"',
    helloWorldOutput: `x86_64
Hello from Docker!
This message shows that your installation appears to be working correctly.`,
    troubleshooting: [
      {
        symptom: 'Cannot connect to the Docker daemon at unix:///Users/<you>/.docker/run/docker.sock',
        fix: 'Run `docker context use desktop-linux` after ensuring Docker.app is running in the menu bar.',
      },
    ],
  },
  {
    id: 'ubuntu',
    label: 'Ubuntu Linux (22.04 LTS / 24.04 LTS)',
    shortLabel: 'Ubuntu',
    prerequisites: [
      '64-bit Ubuntu 22.04 (Jammy) or 24.04 (Noble) on x86_64 or arm64',
      'sudo privileges and outdated unofficial packages (`docker.io`, `docker-doc`, `docker-compose`, `podman-docker`) removed',
    ],
    installFilename: 'ubuntu-docker-engine.sh',
    installCode: `# 1. Remove conflicting older packages if installed
for pkg in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do
  sudo apt-get remove -y "$pkg"
done

# 2. Add Docker's official GPG key and apt repository
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \\
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 3. Install Docker Engine, CLI, containerd, Buildx, and Compose plugin
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`,
    configureNotes:
      'Add your user to the `docker` group (`sudo usermod -aG docker $USER`) and log out/in (or run `newgrp docker`) to run CLI commands without prefixing sudo.',
    startCommand: 'sudo systemctl enable --now docker',
    verifyCommand: 'sudo docker run --rm hello-world && docker compose version',
    helloWorldOutput: `Hello from Docker!
This message shows that your installation appears to be working correctly.`,
    troubleshooting: [
      {
        symptom: 'permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock',
        fix: 'Run `sudo usermod -aG docker $USER` then start a new login shell (`newgrp docker`). Note the docker group grants root-equivalent access.',
      },
    ],
  },
  {
    id: 'debian',
    label: 'Debian Linux (Bookworm 12 / Trixie 13)',
    shortLabel: 'Debian',
    prerequisites: [
      '64-bit Debian 12 (Bookworm) or newer on x86_64 or arm64',
      'No unofficial `docker.io` package remnants',
    ],
    installFilename: 'debian-docker-engine.sh',
    installCode: `# 1. Remove conflicting Debian packages if present
for pkg in docker.io docker-doc docker-compose podman-docker containerd runc; do
  sudo apt-get remove -y "$pkg"
done

# 2. Configure Docker official Debian apt repository
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \\
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 3. Install Docker Engine + plugins
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`,
    configureNotes:
      'On minimal headless Debian VMs, verify `iptables` is present and systemd starts `docker.service` cleanly on boot.',
    startCommand: 'sudo systemctl enable --now docker',
    verifyCommand: 'sudo docker run --rm hello-world',
    helloWorldOutput: `Hello from Docker!
This message shows that your installation appears to be working correctly.`,
    troubleshooting: [
      {
        symptom: '404 Not Found fetching packages from download.docker.com/linux/ubuntu on Debian',
        fix: 'Verify sources.list.d uses `/linux/debian` and Debian `$VERSION_CODENAME` (for example `bookworm`), not `/linux/ubuntu`.',
      },
    ],
  },
  {
    id: 'fedora',
    label: 'Fedora Workstation / Server',
    shortLabel: 'Fedora',
    prerequisites: [
      'Currently supported 64-bit Fedora release (Fedora 40/41+)',
      'Uninstalled `docker`, `docker-client`, `podman-docker` wrappers if using real Docker Engine',
    ],
    installFilename: 'fedora-docker-engine.sh',
    installCode: `# 1. Remove older or Podman compatibility packages if conflicting
sudo dnf remove -y docker docker-client docker-client-latest docker-common docker-latest podman-docker

# 2. Add official Docker Fedora dnf5 repository
sudo dnf -y install dnf-plugins-core
sudo dnf-3 config-manager --add-repo https://download.docker.com/linux/fedora/docker-ce.repo

# 3. Install Docker Engine + Buildx + Compose
sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`,
    configureNotes:
      'Fedora uses SELinux enforcing by default; when using bind mounts (`-v ./dir:/app`), append `:z` or `:Z` so SELinux permits container writes cleanly.',
    startCommand: 'sudo systemctl enable --now docker',
    verifyCommand: 'sudo docker run --rm hello-world',
    helloWorldOutput: `Hello from Docker!
This message shows that your installation appears to be working correctly.`,
    troubleshooting: [
      {
        symptom: 'Permission denied reading host files inside a bind mount on Fedora',
        fix: 'SELinux blocks unlabeled bind mounts. Add `:Z` (`-v ./src:/app/src:Z`) for container-private relabeling.',
      },
    ],
  },
  {
    id: 'rhel',
    label: 'RHEL / Rocky Linux / AlmaLinux',
    shortLabel: 'RHEL-based',
    prerequisites: [
      '64-bit RHEL 8/9 or compatible rebuild (Rocky Linux / AlmaLinux)',
      'Registered RHEL / enabled AppStream repository with `dnf-plugins-core`',
    ],
    installFilename: 'rhel-docker-engine.sh',
    installCode: `# 1. Remove older conflicting packages
sudo dnf remove -y docker docker-client docker-common podman-docker runc

# 2. Register Docker CentOS/RHEL repository
sudo dnf install -y dnf-plugins-core
sudo dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo

# 3. Install Docker Engine, containerd, and plugins
sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`,
    configureNotes:
      'Notice the official Docker RPM repository path for RHEL 9 derivatives is `/linux/centos/docker-ce.repo` (CentOS Stream / RHEL ABI compatible).',
    startCommand: 'sudo systemctl enable --now docker',
    verifyCommand: 'sudo docker run --rm hello-world && sudo systemctl status docker --no-pager',
    helloWorldOutput: `Hello from Docker!
This message shows that your installation appears to be working correctly.`,
    troubleshooting: [
      {
        symptom: 'firewalld / container DNS resolution failures on RHEL 9',
        fix: 'Reload firewalld after starting docker (`sudo firewall-cmd --reload`) and ensure masquerading is permitted on docker0 zone.',
      },
    ],
  },
];
