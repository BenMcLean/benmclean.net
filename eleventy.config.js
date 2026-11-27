import { exec } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { HtmlBasePlugin } from "@11ty/eleventy";
import tailwindcss from "@tailwindcss/postcss";
import postcss from "postcss";

const stylesheet = "src/css/site.css";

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

	// Lets links be written from the root (/about/) even if the site is served from
	// a subfolder, as it is on github.io before the custom domain is set up.
	eleventyConfig.addPlugin(HtmlBasePlugin);

	// Every page uses this layout unless its front matter says otherwise
	eleventyConfig.addGlobalData("layout", "base.njk");

	// Give markdown tables the TUI386 look, and make markdown links buttons
	eleventyConfig.amendLibrary("md", (md) => {
		md.renderer.rules.table_open = () => '<table class="tui386-table tui386-table-bordered">\n';
		md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
			tokens[idx].attrJoin("class", "tui386-btn tui386-btn-bare");
			return self.renderToken(tokens, idx, options);
		};
	});
}

export const config = {
	dir: { input: "src", output: "_site" },
	// Markdown is only markdown: {{ braces }} in your writing and code samples are left alone
	markdownTemplateEngine: false,
};
