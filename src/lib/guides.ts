export const guideLinks = [
  { slug: "android-install", title: "PocketPod 安卓版怎么下载和激活？" },
  { slug: "old-phone", title: "安卓手机离线听歌与机型适配指南" },
  { slug: "wifi-transfer", title: "电脑怎么通过 Wi-Fi 给安卓手机传歌？" },
  { slug: "netease-music", title: "用复古转盘听网易云音乐" },
  { slug: "landscape", title: "横屏听歌，怎么切换磁带、黑胶和 CD 机？" },
] as const;

export type GuideSlug = (typeof guideLinks)[number]["slug"];
