
FROM node:24-bookworm-slim

ARG T3_UID
ARG T3_GID

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y \
    ca-certificates \
    curl \
    git \
    openssh-client \
    bash \
    python3 \
    python3-venv \
    build-essential \
    ripgrep \
    jq \
    unzip \
    nano \
    procps \
    iproute2 \
    bubblewrap \
    && rm -rf /var/lib/apt/lists/*

RUN userdel -r node \
    && groupadd -g "${T3_GID}" t3-user \
    && useradd -m -u "${T3_UID}" \
       -g "${T3_GID}" -s /bin/bash t3-user

ENV HOME=/home/t3-user
ENV PATH="/home/t3-user/.local/bin:${PATH}"
ENV CODEX_HOME=/home/t3-user/.codex

RUN npm install -g @openai/codex

USER t3-user

RUN curl -fsSL --http1.1 \
    --connect-timeout 10 \
    --max-time 60 \
    --retry 3 \
    https://t3.codes/install.sh \
    -o /tmp/install-t3.sh \
    && sh /tmp/install-t3.sh \
    && rm /tmp/install-t3.sh

WORKDIR /home/t3-user/projects

CMD ["t3", "serve"]
