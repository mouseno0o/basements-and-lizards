# Basements and Lizards

A real-time fantasy RPG in the browser, with online co-op.

Always make a NEW site for this. Do not deploy it over a site you already have.

## Automatic updates (best)

In Netlify: Add new project > Import an existing project > GitHub > this repository.
`netlify.toml` already holds the settings, so press Deploy. Every push to `main` then updates the site.

## By hand, with room codes

Needs Node.js 20 or newer. In this folder:

    npm install
    npx netlify-cli deploy --prod

Log in when it asks, then choose "Create & configure a new project".

In the game: menu > Friends > host a party, then send the link or the 5-letter code.

## Quick way (invite codes only)

Drag the `public` folder onto https://app.netlify.com/drop
Friends then join with long copy-and-paste invite codes instead of room codes.
