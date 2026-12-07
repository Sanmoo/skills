# Development environment the Software Factory builds for the Works of this repository (not a production image). It meets the
# Environment contract and carries what the Entry Points run, so the Builder installs nothing but the example's dependencies (npm ci,
# from its lockfile). Builds for linux/amd64 and linux/arm64; each download is checked against the release's published sha256.

# mise.toml and examples/typescript (mise.toml, package.json engines) pin Node 22.23.2 exactly; the official image puts node, npm and
# npx in /usr/local/bin, already on the Factory's fixed PATH.
FROM node:22.23.2-trixie-slim

# The Environment contract (git, gh, docker CLI and daemon, sshd, python3, bash, CA bundle), plus make 4.4.1 (mise.toml; it is
# trixie's version) for the Entry Points and curl for the download below.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      bash ca-certificates curl docker-cli docker.io gh git make openssh-server python3 \
 && rm -rf /var/lib/apt/lists/*

# The example's Secrets Gate runs gitleaks 8.30.1 (examples/typescript/mise.toml), found on the PATH without mise.
RUN set -eu; \
    case "$(dpkg --print-architecture)" in \
      arm64) arch=arm64; sha=e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080 ;; \
      amd64) arch=x64; sha=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb ;; \
      *) echo "unsupported architecture" >&2; exit 1 ;; \
    esac; \
    curl -fsSLo /tmp/gitleaks.tgz "https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_$arch.tar.gz"; \
    echo "$sha  /tmp/gitleaks.tgz" | sha256sum -c -; \
    tar -xzf /tmp/gitleaks.tgz -C /usr/local/bin gitleaks; \
    rm /tmp/gitleaks.tgz
