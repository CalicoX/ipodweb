export const guideLinks = [
  { slug: "android-install", english: "Install and activate PocketPod on Android", title: "PocketPod 安卓版怎么下载和激活？" },
  { slug: "old-phone", english: "Listen offline and check device compatibility", title: "安卓手机离线听歌与机型适配指南" },
  { slug: "wifi-transfer", english: "Transfer music from your computer over Wi-Fi", title: "电脑怎么通过 Wi-Fi 给安卓手机传歌？" },
  { slug: "netease-music", english: "Use the wheel with NetEase Cloud Music", title: "用复古转盘听网易云音乐" },
  { slug: "landscape", english: "Switch between cassette, vinyl and CD players", title: "横屏听歌，怎么切换磁带、黑胶和 CD 机？" },
] as const;

export type GuideSlug = (typeof guideLinks)[number]["slug"];
