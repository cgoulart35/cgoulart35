// What the site and the profile say, written by hand. The build merges it with data/live.json (fetched from
// GitHub every night) into one DATA object that both use.
//
// The one rule: nothing here may go stale. No counts, versions, stars or dates in hand-written text. Anything
// that changes comes from live.json, either through a badge token below or from the repo's GitHub description.
//
// Badge values: a plain string is shown as is. A token is filled in from live.json:
//   {ci}       the latest finished run of the project's CI workflow: passing / failing
//   {release}  the newest GitHub release tag
//   {stars}    the repo's stars
//   {version}  the version in the repo README's title, e.g. "GBot 8.3"
// A badge whose token has no value (no releases yet, say) is left out.
//
// A project's one-line description is the first sentence of its GitHub repo description, unless it sets `line`.

export default {
  user: 'cgoulart35',
  name: 'Christopher Goulart',
  handle: 'StormerG',
  role: 'Software engineer in Massachusetts',
  bio: 'I’m Christopher Goulart, a software engineer in Massachusetts. I build bots, apps and games, and automate everything around them.',
  site: 'https://stormerg.com',

  // Featured projects: in the opening storm, as cards, in the jump list and the terminal.
  // img: the site's picture (site/img). The profile card uses assets/thumb/<id>.jpg or .png.
  featured: [
    { id: 'gbot', name: 'GBot', repo: 'GBot', accent: '#5fe04a', img: 'img/gbot.jpg', url: 'https://gbot.stormerg.com/', tech: 'Python',
      ci: { workflow: 'ci.yml', branch: 'develop' },
      badges: [['CI', '{ci}'], ['version', '{version}'], ['coverage', '100%']] },
    { id: 'zipplepop', name: 'Zipplepop', repo: 'Zipplepop', accent: '#f07fb2', img: 'img/zipplepop.png', url: 'https://github.com/cgoulart35/Zipplepop', tech: 'Flutter',
      ci: { workflow: 'ci.yml', branch: 'main' },
      badges: [['CI', '{ci}'], ['release', '{release}'], ['ads', 'none']] },
    { id: 'longnight', name: 'The Long Night', repo: 'HalloweenEvent', accent: '#f39a45', img: 'img/halloween.png', url: 'https://halloween.stormerg.com/', tech: 'JavaScript, Python',
      ci: { workflow: 'ci.yml', branch: 'master' },
      line: 'A Halloween party game. Scan another player’s QR code to fight them.',
      badges: [['CI', '{ci}'], ['season', 'opens Oct 1']] },
    { id: 'promptcraft', name: 'Promptcraft', repo: 'Promptcraft', accent: '#8cc4e6', img: 'img/promptcraft.png', url: 'https://github.com/cgoulart35/Promptcraft', tech: 'Python',
      badges: [['Claude Code', 'plugin'], ['stars', '{stars}']] },
  ],

  // More projects: the list under the cards (site only).
  more: [
    { repo: 'quick-itzg-minecraft-bds-deployments', line: 'Deploy and maintain Minecraft Bedrock servers on Linux.' },
    { repo: 'YouTube-Python-Tool', line: 'Clean up YouTube playlists that outgrew YouTube.' },
    { repo: 'StormerESP32', line: 'Experiments for the Arduino Nano ESP32.' },
  ],

  links: [
    { name: 'GitHub', url: 'https://github.com/cgoulart35' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/christopher-goulart' },
    { name: 'Discord', url: 'https://discord.stormerg.com' },
  ],
  support: [
    { name: 'Patreon', url: 'https://www.patreon.com/StormerG/membership' },
    { name: 'Buy Me a Coffee', url: 'https://buymeacoffee.com/cgoulart35' },
    { name: 'Venmo', url: 'https://venmo.stormerg.com' },
  ],

  tools: ['Python', 'Flutter', 'JavaScript', 'Docker', 'Firebase', 'GitHub Actions', 'Raspberry Pi', 'Claude Code'],

  // How it ships: each project's path from a change to users. Keys must be featured project names.
  // Profile titles come from `title`; the site's tabs use the name.
  ship: {
    'GBot': { title: 'GBot, from pull request to Discord', steps: [
      ['Pull request', 'Claude reviews the change and comments on the code.'],
      ['Test', 'GitHub Actions runs the full suite at 100% coverage.'],
      ['Build', 'The passing version becomes a Docker image in GitHub’s registry.'],
      ['Deploy', 'A watcher on a Raspberry Pi at home spots the new image and swaps it in.'],
      ['Live', 'GBot logs back in to Discord.']] },
    'The Long Night': { title: 'The Long Night, from pull request to players', steps: [
      ['Pull request', 'Claude reviews the change and comments on the code.'],
      ['Test', 'GitHub Actions checks the game.'],
      ['Build', 'Two ARM images, the API and the web app, go to GitHub’s registry.'],
      ['Deploy', 'A watcher on the Raspberry Pi redeploys when a new image appears.'],
      ['Live', 'Players reach it through a Cloudflare tunnel.']] },
    'Zipplepop': { title: 'Zipplepop, from version tag to download', steps: [
      ['Tag', 'A version tag starts the release, if the changelog says what changed.'],
      ['Test', 'The same checks as every push run again.'],
      ['Build', 'Android is built and signed. iOS is compiled too.'],
      ['Verify', 'The app’s signature and permissions are checked.'],
      ['Release', 'The download goes up on GitHub with checksums.']] },
  },

  // Languages: these are left out of the "Built with" bar (notebook files are huge and would swamp the rest).
  ignoreLanguages: ['Jupyter Notebook', 'HTML', 'CSS', 'Dockerfile', 'Batchfile', 'PowerShell'],
};
