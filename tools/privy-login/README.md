# X sign-in for clippers

Privy's React SDK installs hundreds of megabytes, so it is built here on its own and the result is committed to
`public/vendor/privy`. The site loads it only when someone presses "Sign in with X".

    cd tools/privy-login && npm install --legacy-peer-deps && npm run build
