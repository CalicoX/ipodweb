import { pageMeta } from "@/lib/page-meta";
import Link from "next/link";
import { notFound } from "next/navigation";
import { price, xhs } from "@/lib/pocketpod";
import "./legal.css";

const docs = {
  privacy: [
    ["隐私政策", "Privacy Policy"],
    ["官网访问", "Website visits", "Still.Pilot 运营 PocketPod 官网与安卓版。网站由 Vercel 托管，访问时服务器会处理 IP 地址、浏览器信息和请求记录。官网使用 Google Analytics 统计访问页面、来源、演示播放、皮肤选择和下载入口点击等事件，可能使用 Cookie 和设备标识符。你可以通过浏览器限制或清除 Cookie。", "Still.Pilot operates the PocketPod website and Android app. Vercel hosts the site and processes IP addresses, browser details and requests. Google Analytics measures page views, referrals, demo opens, skin choices and download link clicks. It may use cookies and device identifiers. You can block or clear cookies in your browser."],
    ["激活与更新", "Activation and updates", "激活服务通过 Cloudflare 接收激活码、应用标识和设备标识，用于绑定设备和校验授权。设备标识由 Android ID、应用包名和签名信息经哈希计算生成。后续验证会发送授权凭据和设备标识。检查更新和下载安装包会向更新服务器发起网络请求。", "Our activation service on Cloudflare receives your activation code, app identifier and a device identifier derived by hashing the Android ID, package name and app signature. We use these to bind and verify your license. Later checks send the license credential and device identifier. Update checks and downloads contact our update server."],
    ["媒体与网络", "Media and network access", "音乐、相册和视频功能按授权读取设备上的媒体。Wi-Fi 传歌和 NAS 功能会在你连接的设备之间传输文件，请只在可信网络中使用。你可以在安卓设置里撤销权限，相关功能可能随之受限。使用网易云音乐、哔哩哔哩等在线服务时，登录、搜索和播放请求会涉及相应服务商，适用其隐私政策。", "Media features access music, photos and videos as permitted on your device. Wi-Fi transfer and NAS features exchange files between connected devices. Use trusted networks. Revoking Android permissions may limit these features. Online features involve third-party providers such as NetEase Cloud Music and Bilibili. Their privacy policies apply to sign-in, search and playback requests."],
    ["故障排查", "Diagnostics", "发生异常时，应用会在本地记录错误，并可能在下次启动时自动发送到更新服务器。报告包括出错时间、异常信息和调用栈、应用版本、设备型号、系统构建信息和内存状态，供定位崩溃和兼容性问题。", "The app records errors locally and may automatically upload a report to the update server on the next launch. Reports include timestamps, error messages, stack traces, app version, device model, OS build and memory status to troubleshoot crashes and compatibility."],
    ["订单、保存与个人权利", "Orders, retention and your choices", "购买平台按其政策处理支付。我们使用订单号、联系方式和沟通记录发货、处理退款和售后。授权记录用于授权有效期间的设备校验，其他记录仅在完成相应用途和满足法定保存义务所需期间保留。服务商可能在你所在地区以外处理数据。你可以通过下方小红书链接私信开发者申请查阅、更正、删除信息或撤回同意。我们会先核实请求人的身份，并说明对授权和服务的影响。", "The sales platform processes payment under its own policy. We use order references, contact details and correspondence for delivery, refunds and support. License records support verification while the license is active. Other records are retained as needed for their purposes and legal obligations. Providers may process data outside your region. Message us on RedNote to request access, correction, deletion or withdrawal of consent. We verify requests and explain any impact on your license or service."],
  ],
  terms: [
    ["服务条款", "Terms and Conditions"],
    ["购买内容", "What you buy", `Still.Pilot 提供 PocketPod 安卓复古音乐播放器。当前标价为每份 ${price} 人民币，付款前请核对商品页显示的币种、总价和交付方式。每份包括安装包获取方式及一个单设备激活码，不含实体设备、音乐版权或第三方会员。`, `Still.Pilot offers PocketPod, a retro Android music player. The listed price is CNY ${price.slice(1)} per license. Check the currency, total price and delivery method before payment. Each purchase includes installer access and one activation code for one device. Hardware, music rights and third-party memberships are excluded.`],
    ["安装和交付", "Installation and delivery", "需要 Android 8.0 或以上版本，不支持 iOS。旧设备的 3D 动画可能卡顿。通过小红书或爱发电购买后，请通过原平台私信开发者核对订单。目前人工发码，无法即时交付。首次激活需要联网，之后可离线播放本地音乐，应用可能定期联网验证授权。", "Android 8.0 or later is required. iOS is unsupported. Older devices may stutter during 3D animations. After purchasing on RedNote or Afdian, message the developer on that platform for order verification. Delivery is manual and may take time. Activation requires internet access. Local playback works offline after activation, with periodic online license checks."],
    ["授权与第三方内容", "License and third-party content", "请妥善保管激活码，不要公开、共享或转售。换机前请凭原订单联系开发者处理绑定。仅使用你有权访问的内容。在线服务的可用性取决于第三方平台、地区和账号权限。遇到交付或使用问题，请查看下方退款政策或联系开发者。", "Keep your code private. Do not share or resell it. Contact us with your order before changing devices. Only use content you are entitled to access. Online services depend on provider availability, region and account permissions. For delivery or product issues, see the refund policy below or contact us."],
  ],
  refunds: [
    ["退款政策", "Refund Policy"],
    ["如何申请", "Request a refund", "请优先在原购买平台的订单中申请售后。请提供购买平台、订单号、购买日期和问题描述。若遇到兼容性问题，可补充机型和 Android 版本。请勿发送密码、完整激活码或银行卡资料。", "Start a support request from your original order. Include the platform, order number, purchase date and issue. For compatibility issues, include your device model and Android version. Never send passwords, full activation codes or card details."],
    ["核对与处理", "Review and resolution", "如果重复付款、没有收到激活码、激活失败或商品与描述不符，请说明希望退款还是补发。我们会核对订单、交付和激活记录，向你反馈处理结果。其他退款请求也可通过上述渠道提交。", "For duplicate charges, missing codes, activation failures or a product that differs from its description, tell us whether you prefer a refund or replacement. We review order, delivery and activation records and communicate the outcome. You may submit other refund requests through the same channels."],
    ["期限与到账", "Timing and payment", "退款申请期限和处理方式依适用法律及原购买平台规则执行，请尽早联系。退款获批后通过原购买渠道处理，到账时间取决于平台和支付机构。本政策不影响你的法定消费者权利。", "Request deadlines and procedures follow applicable law and the original platform’s rules. Contact us promptly. Approved refunds are processed through the original sales channel. Timing depends on the platform and payment provider. Your statutory consumer rights remain unaffected."],
  ],
};

type Props = { params: Promise<{policy:string}> };
export function generateStaticParams() {
  return Object.keys(docs).map(policy => ({policy}));
}
function getDoc(key:string) {
  if (!Object.hasOwn(docs,key)) notFound();
  return docs[key as keyof typeof docs];
}
export async function generateMetadata({params}:Props) {
  const { policy } = await params;
  const [title, ...sections] = getDoc(policy);
  const topics = sections.map(([heading]) => heading).join("、");
  return pageMeta("/legal/" + policy, title.join(" · ") + " | PocketPod",
    `PocketPod ${title[0]}（中英双语），涵盖${topics}。附开发者联系方式。`);
}
export default async function Policy({params}:Props) {
  const [title,...sections]=getDoc((await params).policy);
  return <main className="pod-legal">
    <nav><Link href="/">← PocketPod</Link><a href="#english">English ↓</a></nav>
    {title.map((label,i)=><article key={label} lang={i?"en":"zh-CN"} id={i?"english":"chinese"}>
      <small>Still.Pilot　/　2026-12-19</small>
      {i?<h2>{label}</h2>:<h1>{label}</h1>}
      {sections.map(row=><section key={row[0]}><h3>{row[i]}</h3><p>{row[i+2]}</p></section>)}
      <a href={xhs}>{i ? "Contact Still.Pilot on RedNote" : "在小红书私信 Still.Pilot"}</a>
      {i === 1 && <a href="#chinese" lang="zh-CN" className="ml-6">中文 ↑</a>}
    </article>)}
  </main>;
}
