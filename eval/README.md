# Tests with real models

`npm test` checks the tools with fakes. The journey checks the promise: somebody who knows nothing gets from the first question to the
first film by chat.

```sh
npm run build && (cd ../help && npm run build)
node eval/journey/journey.mjs <docker host> computer --lang de     # assistant with cinevia-setup: it installs itself
node eval/journey/journey.mjs <docker host> phone --lang en        # public help only: the person types the commands
```

Run it before every release of cinevia-setup or cinevia-help and after changes to install.sh, pairing or the first access; both ways can run at
the same time. A run takes minutes and costs tokens, so it is not part of the CI. The release under test is the published server.

- The assistant is a fresh model without any knowledge of this project. A second model plays the person and does only what it is asked to.
- Commands really run on an empty Debian with systemd; browser and app are played through the API of the server.
- The result is read from the server: service, access, pairing, film in the library, film delivered.
- One run is a sample: models answer differently each time. Read the transcript, it shows where people would stumble.
- Not covered: buying the app, a real Apple device, Raspberry Pi hardware, the Bonjour search, sudo with a password, disks to mount.
