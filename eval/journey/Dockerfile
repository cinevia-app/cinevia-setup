# An empty small computer: Debian with systemd and SSH, nothing of Cinevia
FROM debian:12
RUN apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends \
    systemd systemd-sysv dbus openssh-server sudo curl ca-certificates tzdata procps iproute2 >/dev/null && rm -rf /var/lib/apt/lists/*
RUN systemctl mask systemd-resolved systemd-networkd systemd-timesyncd getty.target console-getty.service >/dev/null 2>&1 || true
RUN useradd -m -s /bin/bash anna && echo 'anna ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/anna && mkdir -p /home/anna/.ssh "/srv/films"
COPY ["film.mp4", "/srv/films/Test Film (2020).mp4"]
COPY key.pub /home/anna/.ssh/authorized_keys
RUN chown -R anna:anna /home/anna/.ssh && chmod 700 /home/anna/.ssh && chmod 600 /home/anna/.ssh/authorized_keys && chmod -R a+rX /srv/films
STOPSIGNAL SIGRTMIN+3
CMD ["bash", "-c", "mount -o remount,rw /sys/fs/cgroup; exec /sbin/init"]
