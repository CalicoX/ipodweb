export const guideLinks = [
  { slug: "android-install", title: "PocketPod 安卓版怎么下载和激活？" },
  { slug: "old-phone", title: "把旧安卓手机变成一台离线随身听" },
  { slug: "netease-music", title: "用复古转盘听网易云音乐" },
  { slug: "landscape", title: "横屏听歌，怎么切换磁带、黑胶和 CD 机？" },
] as const;

export type GuideSlug = (typeof guideLinks)[number]["slug"];
