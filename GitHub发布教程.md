# GitHub 发布教程｜照着点就能上线

这份教程只负责把**看板网页程序**发布成网址。你和其他人以后打开这个网址，各自上传自己的数据文件使用。网站不会自动读取你电脑里的 Excel，也不会让别人看到你上传的数据。

## 先确认两个选择

- **想免费发布，并让知道网址的人都能打开：**下面用 GitHub 的 **Public**（公开）仓库。网站免费；仓库里的网页代码也会对外可见。
- **不想公开代码：**暂时不要按下面的 Public 步骤操作。可以之后改用私有仓库加其他托管方式。无论选哪种方式，都不要把真实业务数据文件上传进代码仓库。

以下步骤建议在电脑浏览器中操作。GitHub 后台英文按钮保留英文原名。

## 第 1 步：把 ZIP 解压

1. 找到 `KOL-自助数据看板.zip`。在 Windows 文件资源管理器中**右键**它，点 **Extract All…**（如果系统是中文，就是“全部解压缩”）。
2. 点 **Extract**（“提取”）。打开新出现的文件夹。
3. 你应该能直接看到 `index.html`、`styles.css`、`README.md`，以及 `src`、`vendor`、`templates` 三个文件夹。

解压后的正确结构是：

```text
index.html
styles.css
README.md
GitHub发布教程.md
src/
  app.js
  model.js
  parser.js
  demo.js
vendor/
  jszip.min.js
  JSZip-LICENSE.md
templates/
  年度投放模板.csv
  促销表现模板.csv
  素材台账模板.csv
  促销日历模板.csv
```

**先试运行一下：**双击 `index.html`，浏览器应显示“KOL 投放洞察”。点击“载入虚构示例”，能看到数字，说明程序文件齐全。

## 第 2 步：在 GitHub 创建一个空仓库

1. 打开 [github.com](https://github.com)，登录你自己的 GitHub 账号。
2. 打开 [github.com/new](https://github.com/new)。这就是 **Create a new repository** 页面。
3. **Repository name** 填一个英文名字，例如 `kol-insight-dashboard`。这个名字会成为网址的一部分。
4. **Visibility** 选择 **Public**。
5. **Add a README file** 不要勾选；`.gitignore` 和 **License** 保持默认的 **None**。
6. 点页面底部绿色的 **Create repository**。

创建后你会进入一个空仓库页面。此时网址类似 `https://github.com/你的用户名/kol-insight-dashboard`；**这是代码页面，还不是看板网站网址。**

## 第 3 步：上传网页程序

1. 在空仓库页面找到 **uploading an existing file**，点击它。若看不到这行字，点仓库上方 **Add file → Upload files**。
2. 回到第 1 步解压出来的文件夹。选中**里面的内容**：`index.html`、`styles.css`、`README.md`、`GitHub发布教程.md`、`src` 文件夹、`vendor` 文件夹、`templates` 文件夹。
3. 把选中的内容拖到 GitHub 的 **Drag files here to add them to your repository** 方框里。等待文件列表出现。
4. 在上传列表里检查是否有 `index.html`、`src/app.js`、`vendor/jszip.min.js`。看不到这些路径就先不要提交，说明文件或文件夹没传完整。
5. 页面底部 **Commit changes** 区域：标题可以保持默认；选择 **Commit directly to the main branch**；点绿色 **Commit changes**。

**容易出错的地方：**拖的是解压文件夹里的内容，**不是整个外层文件夹，也不是那个 ZIP 文件**。提交后，仓库首页最上层就应直接看到 `index.html`。如果只看到一个 `kol-insight-import` 文件夹，说明多包了一层；GitHub Pages 按下面设置时会找不到网页。

## 第 4 步：开启 GitHub Pages

1. 在刚创建的仓库页面，上方点 **Settings**。
2. 在左侧菜单往下找到 **Pages**，点击。
3. 找到 **Build and deployment**。**Source** 下拉框选 **Deploy from a branch**。
4. **Branch** 第一格选 **main**；第二格选 **/ (root)**；点旁边的 **Save**。
5. 等待约 1–5 分钟，刷新这个 **Pages** 页面。出现 **Your site is live at ...** 或 **Visit site** 时，点网址打开。

假设用户名是 `myname`、仓库名是 `kol-insight-dashboard`，看板网址通常是：

```text
https://myname.github.io/kol-insight-dashboard/
```

复制这个 **github.io** 网址给别人。不要发 `github.com/...` 的仓库网址，也不要发自己电脑上的 `file:///...` 地址。

## 第 5 步：确认其他人能用

1. 用浏览器的无痕窗口打开刚才的 `github.io` 网址。
2. 应看到“KOL 投放洞察”的**数据导入**页。因为还没人上传数据，初始没有业务数字，这是正常的。
3. 点 **载入虚构示例**。再点左侧“表现总览”“达人档案”“促销专栏”，应能看到虚构数据。
4. 回到“数据导入”，上传你自己的 CSV 或 XLSX，才会得到你的分析结果。真实文件留在该访问者的浏览器中，不会因为网页公开就自动公开。

## 如果打不开，对照这里检查

| 看到的情况 | 最常见原因 | 怎么处理 |
| --- | --- | --- |
| `404` | 网站还在发布；或 `index.html` 不在仓库最上层；或打开了错误的网址 | 等几分钟刷新 Pages；回仓库首页确认最上层有 `index.html`；从 Pages 点 **Visit site** |
| 页面有标题但没有内容或按钮没反应 | `src` 文件夹没有完整上传 | 仓库首页进入 `src`，确认 `app.js`、`model.js`、`parser.js`、`demo.js` 都在 |
| 上传 Excel 报“解析组件未加载” | `vendor/jszip.min.js` 没上传 | 仓库首页进入 `vendor`，确认该文件在，补上传后刷新网站 |
| 只有自己看得到本地数据，别人看不到 | 每位访问者的数据都只在自己的浏览器中 | 请对方打开同一网站，自己导入文件；如果要多人共享同一份自动更新的数据，需要另做后台 |
| 改了代码但网站还是旧版 | Pages 尚未更新，或浏览器缓存 | 等 1–5 分钟；在网站按 **Ctrl+F5** 强制刷新 |

## 以后更新看板代码

收到新版本时，先解压新的 ZIP。打开原 GitHub 仓库，点 **Add file → Upload files**，拖入新版本文件，确认路径仍是 `index.html`、`src/...` 等，点 **Commit changes**。然后等 Pages 自动重新发布。不要上传实际业务数据。
