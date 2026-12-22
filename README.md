# Egern Widgets

个人 Egern 小组件 & 模块集合。

## 红宝书随机单词

考研英语红宝书随机单词小组件，每次刷新展示下一个单词及有道词典释义。

### 功能

- 📖 自动拉取 2026 考研英语红宝书词表（6700+ 词）
- 📝 有道词典标准释义，带词性标注
- 🔄 每 30 分钟自动刷新
- 🎨 适配所有小组件尺寸（含锁屏）

### 安装

在 Egern 中导入以下模块链接：

```
https://raw.githubusercontent.com/Tiomehsh/egern/main/widget/random-word.yaml
```

添加 Egern 小组件到主屏幕，选择 **红宝书随机单词**。

---

## 机场订阅流量监控 (左右版)

自动拉取多个机场的订阅数据，适配系统深色/浅色模式，采用左右信息对照的排版布局。

### 功能

- 📊 直观展示已用流量、总流量、剩余比例饼图及进度条
- 🗓 自动计算到期日或流量重置剩余天数，并用颜色区分紧急程度（如红色代表到期）
- 🌗 完全原生适配 Egern iOS 的深色模式色彩库
- 🏷 支持最多同时挂载 5 个订阅节点环境
- 左右布局让机场名、进度条信息不挤成一堆

### 安装

在 Egern 中导入以下模块链接：

```
https://raw.githubusercontent.com/Tiomehsh/egern/main/widget/sub-widget.yaml
```

**配置环境变量（必填）：**
进入 Egern 的环境变量配置（注意变量名需大写）：
- `NAME1` = 分组名称（可选，如：节点 1）
- `URL1` = 包含 token 的订阅地址链接（必填！）
- `RESET1` = 重置日（可选，1~28数字）
如果你有更多的订阅链接，顺延添加 `NAME2`/`URL2`/`RESET2`。

---

## 电量监控

按照 `pronounAI/Egern` 的 `Subscription-Widget.js` 结构改造，刷新时先触发主动抄表，再显示最新读数，并适配主屏幕及锁屏小组件。

### 功能

- ⚡ 每次到达抄表间隔后调用 `sendMeterPacketTask` 主动抄表
- 🔄 轮询电表接口，等待 `remainingPowerTime` 更新后再渲染
- 🧾 各尺寸两行居中显示「电量还剩」和「数字 + 度」
- 📊 中号右侧用绿色迷你横向柱状图显示今天、昨天、前天的每日用电量
- 📈 大号底部用同色 7 根柱状图显示最近 7 天每日用电量
- 🕒 数据时间固定在右上角，左上角不再显示图标
- 💾 电表或报表接口暂时失败时使用上次成功缓存
- 🌗 支持玻璃透明和经典深浅色两种风格
- 🔐 支持 YYB 获取微信登录 code，Token 缺失或失效时自动续期；密钥通过 Egern 环境变量配置，新 Token 保存在 Egern 本地存储

### 安装

在 Egern 中导入以下模块链接：

```
https://raw.githubusercontent.com/Tiomehsh/egern/main/widget/electricity-widget.yaml
```

**配置环境变量：**

- `YYB_API_KEY`：YYB 账户设置中创建的 API Key；自动登录时必填
- `YYB_ACCOUNT_REF`：YYB 已绑定微信账号的 ID、UIN 或 openid；自动登录时必填
- `YYB_BASE_URL`：YYB 服务地址，默认 `https://yyb.tiome.me`
- `ELECTRICITY_USER_ID`：可选，指定电表服务的 `userId`，用于核对自动登录的账号
- `ELECTRICITY_API_TOKEN`：可选，电表接口 Bearer Token；可以只填 Token，也可以包含 `Bearer ` 前缀。不配置 YYB 时仍可使用此变量手工登录
- `METER_ID`：指定电表 `measureId`，可选；留空时优先选择第一块在线电表
- `METER_NO`：也可以按电表编号选择，可选
- `METER_NAME`：覆盖小组件显示名称，可选
- `POWER_THRESHOLD`：低电量变色阈值（界面不显示），可选；留空采用接口的 `balanceThreshold`
- `MAX_DATA_AGE_HOURS`：数据过期时长，默认 `48`
- `REFRESH_HOURS`：小组件刷新间隔，默认 `1`
- `WIDGET_STYLE`：`glass`（默认）或 `classic`
- `METER_READ_ENABLED`：是否主动抄表，默认 `true`
- `METER_READ_INTERVAL_MINUTES`：两次主动抄表的最短间隔，默认 `30`
- `METER_READ_WAIT_SECONDS`：主动抄表后最多等待时间，默认 `12`
- `METER_READ_POLL_SECONDS`：检查最新读数的间隔，默认 `2`

自动登录需要先在 YYB 扫码绑定与电表相同的微信账号。配置 `YYB_API_KEY` 和 `YYB_ACCOUNT_REF` 后，可留空 `ELECTRICITY_API_TOKEN`。脚本缓存并复用 Token，在缺失或登录失效时调用 `/wxapp/getCode`，随后立即用 code 登录电表服务；每次小组件运行最多续期一次。电表服务对无效 Token 实测返回 `HTTP 200 / code 500 / 网络开小差了!!`，脚本也会对这个固定响应续期重试一次；此响应也可能来自服务故障。请求超时、HTTP 403 和其他普通业务错误不会触发续期。

YYB 的 wxapp 调用会消耗额度，上游失败也计次。YYB 密钥或授权失效、额度耗尽、微信账号需要重新扫码时，仍需到 YYB 处理。不要把密钥或 Token 写入公开 YAML/JS 文件。模块脚本超时为 90 秒，为自动登录和抄表留出时间。

本地检查：`node --test test/electricity-widget.test.cjs`。

---
## 中国移动信息组件

中国移动话费、流量与语音小组件。小号三张信息卡，中号/大号三层圆环；卡片只保留描边、不填充白色，整块直接使用系统透明玻璃材质。支持桌面和锁屏尺寸。

### 安装

在 Egern 中导入模块：

```
https://raw.githubusercontent.com/Tiomehsh/egern/main/widget/china-mobile-bytevalley-egern.yaml
```

在模块 Env 填写 `CM_PHONENUMBER`（11 位移动手机号）。安装并信任 Egern 的 MITM 证书后，打开「中国移动」App，用短信验证码登录一次以捕获登录参数。随后在 Egern 小组件图库选择 `中国移动信息组件`。如果启用了原 Hark 仪表盘模块，先关闭原模块，避免重复处理登录请求。

数据查询与保活逻辑来自 [zhaohantao1360-hash/Hark](https://github.com/zhaohantao1360-hash/Hark)。

---

## Sub2API 额度用量

在 Egern 小组件中显示 Sub2API 今日用量、本周用量和月度用量，数据来自 Sub2API active subscription 的日/周/月美元额度字段。

### 功能

- 📊 用三条进度条显示今日、本周、月度已用额度 / 总额度
- 🧮 显示已用百分比和剩余额度
- 🔐 通过 Sub2API 邮箱 + 密码登录获取管理端 access token
- 🌗 适配深色/浅色模式

### 安装

在 Egern 中导入以下模块链接：

```
https://raw.githubusercontent.com/Tiomehsh/egern/main/widget/sub2api-usage.yaml
```

**配置环境变量（必填）：**
- `BASE_URL` = Sub2API 站点根地址，例如 `https://example.com`
- `EMAIL` = Sub2API 登录邮箱
- `PASSWORD` = Sub2API 登录密码
- `SUBSCRIPTION_INDEX` = 订阅序号，可选，默认 `1`

---

## 中国移动签到

中国移动 App 自动抓包获取 CK 并每日定时签到领奖（由 [ZenmoFeiShi/Qx](https://github.com/ZenmoFeiShi/Qx) 的 Quantumult X 脚本转换并适配 Egern 原生 API）。

### 功能

- 🔑 自动捕获活动会话、App Token 与自动登录模板，CK 过期时自动刷新
- ✅ 每日定时执行签到并自动领取任务奖励（默认 `08:05`，可在模块参数里可视化开关「获取CK / 自动签到 / 自动领奖」并设置「签到小时 / 签到分钟」）
- 🔔 抓包成功、签到结果及 CK 失效均推送系统通知

### 安装

在 Egern 中导入以下模块链接：

```
https://raw.githubusercontent.com/Tiomehsh/egern/main/modules/cmcc-sign.yaml
```

开启 Egern MITM 并信任证书后，冷启动一次「中国移动」App，进入 **我的 → 签到有礼** 页面，收到「CK 已获取」通知后即可手动运行一次任务「中国移动签到」验证，之后将按计划每日自动签到。

---
