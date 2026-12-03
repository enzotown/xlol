export type SearchEngine = "bing" | "duckduckgo" | "wikipedia";

export const SEARCH_ENGINES: Record<SearchEngine, { label: string; url: string }> = {
  bing: { label: "Bing", url: "https://www.bing.com/search?q=" },
  duckduckgo: { label: "DuckDuckGo", url: "https://html.duckduckgo.com/html/?q=" },
  wikipedia: { label: "Wikipedia", url: "https://en.wikipedia.org/w/index.php?search=" },
};

export type Settings = {
  engine: SearchEngine;
  stealth: boolean; // send every game/app through the proxy, even ones that could load directly
};

export const DEFAULT_SETTINGS: Settings = { engine: "bing", stealth: false };

export function resolveInput(input: string, engine: SearchEngine): string | null {
  const t = input.trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) {
    try {
      return new URL(t).toString();
    } catch {
      return null;
    }
  }
  if (!/\s/.test(t) && /^[^/\s]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(t)) {
    try {
      return new URL(`https://${t}`).toString();
    } catch {
      /* fall through to search */
    }
  }
  return SEARCH_ENGINES[engine].url + encodeURIComponent(t);
}

export function proxify(url: string): string {
  return `/api/public/proxy?url=${encodeURIComponent(url)}`;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export type Launchable = {
  name: string;
  url: string;
  icon: string;
  tag: string;
  /** Loads straight in the frame (fast). Otherwise it goes through the Nebula proxy. */
  direct: boolean;
  openSource?: boolean;
};

export const GAMES: Launchable[] = [
  { name: "2048", url: "https://gabrielecirulli.github.io/2048/", icon: "🔢", tag: "Puzzle", direct: true, openSource: true },
  { name: "Hextris", url: "https://hextris.github.io/hextris/", icon: "⬡", tag: "Puzzle", direct: true, openSource: true },
  { name: "Floppy Bird", url: "https://nebezb.com/floppybird/", icon: "🐤", tag: "Arcade", direct: true, openSource: true },
  { name: "React Tetris", url: "https://chvin.github.io/react-tetris/", icon: "🧱", tag: "Arcade", direct: true, openSource: true },
  { name: "Clumsy Bird", url: "https://ellisonleao.github.io/clumsy-bird/", icon: "🐦", tag: "Arcade", direct: true, openSource: true },
  { name: "HexGL", url: "https://hexgl.bkcore.com/play/", icon: "🏎️", tag: "Racing", direct: true, openSource: true },
  { name: "Astray", url: "https://wwwtyro.github.io/Astray/", icon: "🌀", tag: "3D Maze", direct: true, openSource: true },
  { name: "Tower Builder", url: "https://iamkun.github.io/tower_game/", icon: "🏗️", tag: "Arcade", direct: true, openSource: true },
  { name: "Duck Hunt JS", url: "https://duckhuntjs.com/", icon: "🦆", tag: "Shooter", direct: true, openSource: true },
  { name: "Untrusted", url: "https://alexnisnevich.github.io/untrusted/", icon: "💻", tag: "Hacker puzzle", direct: true, openSource: true },
  { name: "A Dark Room", url: "https://adarkroom.doublespeakgames.com/", icon: "🔥", tag: "Adventure", direct: true, openSource: true },
  { name: "Cube Composer", url: "https://david-peter.de/cube-composer/", icon: "🧊", tag: "Puzzle", direct: true, openSource: true },
  { name: "Sandspiel", url: "https://sandspiel.club/", icon: "⏳", tag: "Sandbox", direct: true, openSource: true },
  { name: "Particle Clicker", url: "https://particle-clicker.web.cern.ch/", icon: "⚛️", tag: "Clicker", direct: true, openSource: true },
  { name: "Cookie Clicker", url: "https://orteil.dashnet.org/cookieclicker/", icon: "🍪", tag: "Clicker", direct: true },
  { name: "Slither.io", url: "https://slither.io/", icon: "🐍", tag: "Multiplayer", direct: true },
  { name: "Krunker", url: "https://krunker.io/", icon: "🔫", tag: "FPS", direct: true },
  { name: "Shell Shockers", url: "https://shellshock.io/", icon: "🥚", tag: "FPS", direct: true },
  { name: "Diep.io", url: "https://diep.io/", icon: "🔵", tag: "Multiplayer", direct: true },
  { name: "Skribbl.io", url: "https://skribbl.io/", icon: "✏️", tag: "Party", direct: true },
  { name: "Paper.io", url: "https://paper-io.com/", icon: "🟦", tag: "Multiplayer", direct: true },
  { name: "Lichess", url: "https://lichess.org/", icon: "♟️", tag: "Chess", direct: false, openSource: true },
  { name: "TETR.IO", url: "https://tetr.io/", icon: "🟪", tag: "Multiplayer", direct: false },
  { name: "Poki", url: "https://poki.com/", icon: "🕹️", tag: "Game hub", direct: false },
  { name: "CrazyGames", url: "https://www.crazygames.com/", icon: "🎲", tag: "Game hub", direct: false },
];

export const APPS: Launchable[] = [
  { name: "Excalidraw", url: "https://excalidraw.com/", icon: "✍️", tag: "Whiteboard", direct: true, openSource: true },
  { name: "tldraw", url: "https://www.tldraw.com/", icon: "🖊️", tag: "Drawing", direct: true, openSource: true },
  { name: "JS Paint", url: "https://jspaint.app/", icon: "🎨", tag: "Paint", direct: true, openSource: true },
  { name: "Squoosh", url: "https://squoosh.app/", icon: "🗜️", tag: "Images", direct: true, openSource: true },
  { name: "Wikipedia", url: "https://www.wikipedia.org/", icon: "📚", tag: "Knowledge", direct: true, openSource: true },
  { name: "Monkeytype", url: "https://monkeytype.com/", icon: "⌨️", tag: "Typing", direct: false, openSource: true },
  { name: "Bing", url: "https://www.bing.com/", icon: "🔎", tag: "Search", direct: false },
  { name: "YouTube", url: "https://www.youtube.com/", icon: "▶️", tag: "Video", direct: false },
  { name: "Twitch", url: "https://www.twitch.tv/", icon: "📺", tag: "Streams", direct: false },
  { name: "Reddit", url: "https://www.reddit.com/", icon: "👽", tag: "Community", direct: false },
  { name: "GitHub", url: "https://github.com/", icon: "🐙", tag: "Code", direct: false },
  { name: "Discord", url: "https://discord.com/app", icon: "💬", tag: "Chat", direct: false },
  { name: "TikTok", url: "https://www.tiktok.com/", icon: "🎵", tag: "Video", direct: false },
  { name: "wx", url: "https://wx.lovable.app/", icon: "🌦️", tag: "App", direct: true },
  { name: "kiwi", url: "https://kiwi.lovable.app/", icon: "🥝", tag: "Website", direct: true },
  { name: "now.gg", url: "https://now.gg/", icon: "☁️", tag: "Cloud gaming", direct: false },
];

export type HomeTile = {
  label: string;
  tone: "games" | "apps" | "discord" | "youtube" | "twitch" | "github" | "tiktok" | "reddit" | "light";
  to?: "/games" | "/apps";
  url?: string;
  icon: string;
};

export const HOME_TILES: HomeTile[] = [
  { label: "Games", tone: "games", to: "/games", icon: "🎮" },
  { label: "Apps", tone: "apps", to: "/apps", icon: "🧩" },
  { label: "Discord", tone: "discord", url: "https://discord.com/app", icon: "💬" },
  { label: "YouTube", tone: "youtube", url: "https://www.youtube.com/", icon: "▶" },
  { label: "GitHub", tone: "github", url: "https://github.com/", icon: "🐙" },
  { label: "Wikipedia", tone: "light", url: "https://www.wikipedia.org/", icon: "📚" },
  { label: "now.gg", tone: "light", url: "https://now.gg/", icon: "☁️" },
  { label: "Reddit", tone: "reddit", url: "https://www.reddit.com/", icon: "👽" },
  { label: "TikTok", tone: "tiktok", url: "https://www.tiktok.com/", icon: "🎵" },
  { label: "Twitch", tone: "twitch", url: "https://www.twitch.tv/", icon: "📺" },
  { label: "wx", tone: "light", url: "https://wx.lovable.app/", icon: "🌦️" },
  { label: "kiwi", tone: "light", url: "https://kiwi.lovable.app/", icon: "🥝" },
];

export const TAGLINES = [
  "the stars are unblocked",
  "browse at warp speed",
  "your portal to everything",
  "no limits, just vibes",
  "powered by stardust",
];
