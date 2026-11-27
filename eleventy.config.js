import { exec } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { HtmlBasePlugin } from "@11ty/eleventy";
import tailwindcss from "@tailwindcss/postcss";
import postcss from "postcss";

const stylesheet = "src/css/site.css";

// Makes the first line of a quote the title of its window. A quote which starts with
// something else, such as a list, or which is only one line, gets no title.
function windowTitles({ tokens, Token }) {
	for (let i = 0; i < tokens.length; i++) {
		if (tokens[i].type !== "blockquote_open") continue;
		const [open, inline, close] = tokens.slice(i + 1, i + 4);
		if (open.type !== "paragraph_open" && open.type !== "heading_open") continue;
		const end = inline.children.findIndex((t) => t.type === "softbreak" || t.type === "hardbreak");
		if (end < 0) {
			if (tokens[i + 4].type === "blockquote_close") continue;
			open.tag = close.tag = "p";
			open.attrSet("class", "tui386-window-title");
		} else {
			// Formatting which runs on to the second line can't be split
			if (inline.children[end].level > 0) continue;
			const title = [new Token("paragraph_open", "p", 1), new Token("inline", "", 0), new Token("paragraph_close", "p", -1)];
			title[0].attrSet("class", "tui386-window-title");
			title[0].block = title[2].block = true;
			title[1].children = inline.children.splice(0, end + 1).slice(0, -1);
			tokens.splice(i + 1, 0, ...title);
		}
	}
}

export default function (eleventyConfig) {
	// Compile Tailwind (and TUI386, which it imports) before each build, including
	// rebuilds under --serve, so new utility classes show up as you write them.
	const css = postcss([tailwindcss({ optimize: true })]);
	eleventyConfig.on("eleventy.before", async ({ directories }) => {
		const to = path.join(directories.output, "css/site.css");
		const result = await css.process(await readFile(stylesheet, "utf8"), { from: stylesheet, to });
		await mkdir(path.dirname(to), { recursive: true });
		await writeFile(to, result.css);
	});
	eleventyConfig.addWatchTarget("src/css/");

	// preview.cmd (Windows) sets this to open the browser once the server is listening
	if (process.env.OPEN_BROWSER) {
		eleventyConfig.setServerOptions({
			ready(server) {
				delete process.env.OPEN_BROWSER; // only once, even if the server restarts
				exec(`start "" "${server.getServerUrl("localhost")}"`);
			},
		});
	}

	// Files that are copied as they are. src/images/me.png is served at /images/me.png.
	eleventyConfig.addPassthroughCopy("src/**/*.{avif,gif,ico,jpg,jpeg,png,svg,webp,pdf,txt}");

	// TUI386's script, for the intro animation
	eleventyConfig.addPassthroughCopy({ "node_modules/tui386/dist/tui386.min.js": "js/tui386.js" });

	// Lets links be written from the root (/about/) even if the site is served from
	// a subfolder, as it is on github.io before the custom domain is set up.
	eleventyConfig.addPlugin(HtmlBasePlugin);

	// Every page uses this layout unless its front matter says otherwise
	eleventyConfig.addGlobalData("layout", "base.njk");

	// Give markdown tables the TUI386 look, make the largest markdown headings banners,
	// put markdown quotes in windows, and make markdown links buttons, opening web
	// addresses in a new tab
	eleventyConfig.amendLibrary("md", (md) => {
		md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
			if (tokens[idx].tag === "h1") tokens[idx].attrJoin("class", "tui386-banner");
			return self.renderToken(tokens, idx, options);
		};
		md.renderer.rules.table_open = () => '<table class="tui386-table tui386-table-bordered">\n';
		md.renderer.rules.blockquote_open = () => '<blockquote class="tui386-window tui386-window-cyan">\n';
		md.core.ruler.push("window_titles", windowTitles);
		md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
			tokens[idx].attrJoin("class", "tui386-btn tui386-btn-bare");
			if (/^https?:/i.test(tokens[idx].attrGet("href"))) tokens[idx].attrSet("target", "_blank");
			return self.renderToken(tokens, idx, options);
		};
	});
}

export const config = {
	dir: { input: "src", output: "_site" },
	// Markdown is only markdown: {{ braces }} in your writing and code samples are left alone
	markdownTemplateEngine: false,
};
