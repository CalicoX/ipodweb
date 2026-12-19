export const name = "PocketPod";
export const title = "PocketPod 安卓复古音乐播放器｜转盘、磁带、黑胶与 CD 随身听";
export const description =
  "把随身听装回安卓手机。PocketPod 支持转盘选歌、Cover Flow 专辑浏览、黑胶唱机、磁带、收音机和透明 CD 机，提供 9 套皮肤、本地无损播放、网易云音乐和 Wi-Fi 传歌。可通过 Gumroad 自动获取密钥，或在小红书咨询购买。";

export const priceCNY = "9.9";
export const price = `¥${priceCNY}`;
export const compatibility = "需要 Android 8.0 或更高版本。部分老机型在翻动 3D 专辑或切换播放界面时可能卡顿，购买前请先咨询机型适配情况。";
export const xhs = "https://xhslink.com/o/4uRxASzgtd6";
export const siteURL = new URL(process.env.SITE_URL || "https://ipodweb.vercel.app/");

export const gumroadOffer = {
  "@type": "Offer",
  price: "1.99",
  priceCurrency: "USD",
  url: "https://2789021072752.gumroad.com/l/PocketPods",
  availability: "https://schema.org/InStock",
};

export const appOffer = {
  "@type": "Offer",
  price: priceCNY,
  priceCurrency: "CNY",
  url: new URL("/download", siteURL).href,
};

export const homeLanguages = { "zh-CN": "/", en: "/en", "x-default": "/" };

export const modes = [
  {
    name: "磁带机",
    en: "Cassette",
    file: "wind",
    description: "Watch the tape wind from reel to reel. Change tracks and the cassette label changes too.",
    text: "按下播放，看磁带从一个卷轴慢慢绕到另一个。切换歌曲，连磁带封面也跟着换。",
    x: 65.6,
    y: 41.7,
    color: "#f4bd50",
  },
  {
    name: "黑胶唱机",
    en: "Vinyl",
    file: "needle",
    description: "Lower the needle to play. Lift the tonearm and return it to its rest to pause.",
    text: "把唱臂轻轻移到唱片上，落针开唱。想停一会儿，就把唱臂拨回原位。",
    x: 33.6,
    y: 50,
    color: "#ced7ce",
  },
  {
    name: "收音机",
    en: "Radio",
    file: "wave",
    description: "Drag the red playhead across the waveform to hear that last line again.",
    text: "整首歌铺成一条波形。拖动红色指针，跳回刚才没听够的那几秒。",
    x: 84.4,
    y: 64,
    color: "#e99471",
  },
  {
    name: "透明 CD 机",
    en: "Discman",
    file: "swap",
    description: "Pick an album, lift the clear lid, swap discs and close it to play.",
    text: "翻一翻立体唱片盒，挑好专辑。打开透明上盖，换碟，合盖播放。",
    x: 26.5,
    y: 41.3,
    color: "#b6cbd5",
  },
  {
    name: "专辑墙",
    en: "Cover Flow",
    file: "flow",
    description: "Turn your phone sideways and flip through the covers. Open an album to pick a track.",
    text: "横过手机，滑动浏览专辑封面。选中一张，打开曲目列表，从第一首听起。",
    x: 50,
    y: 40,
    color: "#dbccae",
  },
];

export const skins = [
  ["home", "经典银", "Classic", "银色机身、黑色转盘，蓝色选中条在分屏菜单里一格一格跳动。", "A silver body, a black wheel and a blue highlight that follows every turn."],
  ["CLASSIC_DARK", "石墨黑", "Classic Dark", "深灰金属面板搭配红色转盘，保留经典分屏菜单。", "A graphite faceplate and a red wheel frame the classic split menu."],
  ["ALL_BLACK", "曜石黑", "All Black", "屏幕边框融进纯黑机身，只留下醒目的红色转盘。", "The bezel disappears into black, leaving the red wheel in focus."],
  ["MODERN", "磨砂玻璃", "Modern", "专辑封面铺满屏幕，菜单浮在半透明的玻璃上。", "Album art fills the screen behind a frosted glass menu."],
  ["NIGHT", "夜色", "Night", "暗色全宽列表，底部迷你播放条随时显示当前歌曲。", "A full-width dark list with a mini player at the bottom."],
  ["AURORA", "极光蓝", "Aurora", "浅蓝机身配上柔和的高亮条，像一台轻巧的彩色随身听。", "A pale blue body and soft highlights recall the pocket players of the early 2000s."],
  ["PIXEL", "像素", "Pixel", "荧光绿的像素字和图标，重现老式显示器的微光。", "Glowing green type and pixel icons echo a vintage monitor."],
  ["TAPE", "磁带", "Tape", "卷轴随着播放转动，倾斜手机，磁带外壳的反光也随之移动。", "The reels turn as you listen. Tilt your phone to catch the light on the case."],
  ["GBA_SP", "翻盖掌机", "GBA SP", "半透明机壳，十字方向键和 A、B 键，用熟悉的手感选歌。", "A translucent shell, a D-pad and A and B buttons for browsing your music."],
];

export const faq = [
  [
    "PocketPod 支持哪些设备？",
    compatibility,
  ],
  [
    "怎样安装和激活？",
    `Gumroad 售价 US$${gumroadOffer.price}，付款后在订单页下载最新版并复制密钥。小红书购买 ${price}，由开发者手动发码。安装后联网输入对应渠道的激活码。`,
  ],
  [
    "可以不联网听歌吗？",
    "可以。激活后，授权读取本地音乐，或先用 Wi-Fi 把歌曲传到手机，就能离线播放。网易云音乐、B 站等在线功能需要联网。",
  ],
  [
    "怎么更换皮肤和横屏模式？",
    "在 App 的「设置」中选择竖屏皮肤和横屏模式。可以单独搭配，比如竖屏用经典银，横屏用透明 CD 机。",
  ],
];

export const englishFaq = [
  ["Which devices can run PocketPod?", "Android 8.0 or later is required. Older phones may stutter during 3D animations. Check compatibility before buying."],
  ["How do I install and activate it?", `On Gumroad (US$${gumroadOffer.price}), download the latest APK and copy your key from the order page. On RedNote (${price}), the developer sends the key manually. Install the APK, connect to the internet and enter your key.`],
  ["Can I listen offline?", "Yes. After activation, allow access to local music or transfer tracks over Wi-Fi. Online services such as NetEase Cloud Music and Bilibili still need an internet connection."],
  ["How do I switch skins and players?", "Choose a portrait skin and a landscape player separately in Settings. Try Classic in portrait and the clear CD player in landscape."],
];
