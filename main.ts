import { App, Plugin, PluginSettingTab, Setting } from "obsidian";

interface GlowGraphSettings {
  enabled: boolean;
  glowIntensity: number;
  glowColor: string;
  linkGlowColor: string;
  enableAnimation: boolean;
  animationSpeed: number;
}

const DEFAULT_SETTINGS: GlowGraphSettings = {
  enabled: true,
  glowIntensity: 1,
  glowColor: "#6496FF",
  linkGlowColor: "#6496FF",
  enableAnimation: true,
  animationSpeed: 2,
};

export default class GlowGraphPlugin extends Plugin {
  settings: GlowGraphSettings;
  private graphObserver: MutationObserver | null = null;

  async onload() {
    await this.loadSettings();

    // Add the ribbon icon
    this.addRibbonIcon("dot-network", "Toggle Glow Graph", () => {
      this.settings.enabled = !this.settings.enabled;
      this.saveSettings();
      this.updateGraphGlow();
    });

    // Add settings tab
    this.addSettingTab(new GlowGraphSettingTab(this.app, this));

    // Initial setup
    this.setupGraphObserver();
  }

  onunload() {
    if (this.graphObserver) {
      this.graphObserver.disconnect();
    }
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  private setupGraphObserver() {
    const graphLeaves = this.app.workspace.getLeavesOfType("graph");
    graphLeaves.forEach((leaf) => {
      this.observeGraphView(leaf.view as any);
    });

    // Monitor for new graph views
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        const newGraphLeaves = this.app.workspace.getLeavesOfType("graph");
        newGraphLeaves.forEach((leaf) => {
          this.observeGraphView(leaf.view as any);
        });
      })
    );
  }

  private observeGraphView(view: any) {
    if (!view || !view.renderer) return;

    const canvas = view.renderer.canvas as HTMLCanvasElement;
    if (!canvas) return;

    // Wait for graph to render
    setTimeout(() => {
      this.applyGlowEffects(view);
    }, 500);

    // Observe changes to the graph
    if (this.graphObserver) {
      this.graphObserver.disconnect();
    }

    this.graphObserver = new MutationObserver(() => {
      this.applyGlowEffects(view);
    });

    this.graphObserver.observe(canvas.parentElement || canvas, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  }

  private applyGlowEffects(view: any) {
    if (!this.settings.enabled) {
      this.removeGlowEffects(view);
      return;
    }

    try {
      const canvas = view.renderer.canvas as HTMLCanvasElement;
      if (!canvas) return;

      // Apply glow to SVG elements if they exist
      const svgElements = canvas.parentElement?.querySelectorAll("svg");
      if (svgElements) {
        svgElements.forEach((svg) => {
          this.applyGlowToSVG(svg as SVGElement);
        });
      }

      // Apply glow via canvas context manipulation
      this.applyCanvasGlow(canvas);
    } catch (error) {
      console.error("Error applying glow effects:", error);
    }
  }

  private applyGlowToSVG(svg: SVGElement) {
    // Apply glow filter to SVG
    let defs = svg.querySelector("defs") as SVGDefsElement | null;
    if (!defs) {
      defs = document.createElementNS("http://www.w3.org/2000/svg", "defs") as SVGDefsElement;
      svg.insertBefore(defs, svg.firstChild);
    }

    // Remove existing glow filter
    const existingFilter = defs.querySelector("#glow-filter");
    if (existingFilter) {
      existingFilter.remove();
    }

    // Create new glow filter
    const filter = document.createElementNS("http://www.w3.org/2000/svg", "filter") as SVGFilterElement;
    filter.id = "glow-filter";
    filter.setAttribute("x", "-50%");
    filter.setAttribute("y", "-50%");
    filter.setAttribute("width", "200%");
    filter.setAttribute("height", "200%");

    // Gaussian blur
    const blur = document.createElementNS("http://www.w3.org/2000/svg", "feGaussianBlur");
    blur.setAttribute("stdDeviation", String(this.settings.glowIntensity * 4));
    blur.setAttribute("result", "coloredBlur");

    // Flood
    const flood = document.createElementNS("http://www.w3.org/2000/svg", "feFlood");
    flood.setAttribute("flood-color", this.settings.glowColor);
    flood.setAttribute("flood-opacity", String(0.3 * this.settings.glowIntensity));
    flood.setAttribute("result", "glowColor");

    // Composite
    const composite = document.createElementNS("http://www.w3.org/2000/svg", "feComposite");
    composite.setAttribute("in", "glowColor");
    composite.setAttribute("in2", "coloredBlur");
    composite.setAttribute("operator", "in");
    composite.setAttribute("result", "softGlow");

    // Merge
    const merge = document.createElementNS("http://www.w3.org/2000/svg", "feMerge") as SVGFEMergeElement;
    const mergeNode1 = document.createElementNS("http://www.w3.org/2000/svg", "feMergeNode");
    mergeNode1.setAttribute("in", "softGlow");
    const mergeNode2 = document.createElementNS("http://www.w3.org/2000/svg", "feMergeNode");
    mergeNode2.setAttribute("in", "SourceGraphic");

    merge.appendChild(mergeNode1);
    merge.appendChild(mergeNode2);

    filter.appendChild(blur);
    filter.appendChild(flood);
    filter.appendChild(composite);
    filter.appendChild(merge);

    defs.appendChild(filter);

    // Apply filter to circles (nodes) and lines (links)
    const nodes = svg.querySelectorAll("circle");
    nodes.forEach((node) => {
      (node as SVGElement).setAttribute("filter", "url(#glow-filter)");
      (node as SVGElement).classList.add("glow-node");
      if (this.settings.enableAnimation) {
        (node as SVGElement).classList.add("glow-animated");
      }
    });

    const lines = svg.querySelectorAll("line, path[stroke]");
    lines.forEach((line) => {
      (line as SVGElement).setAttribute("filter", "url(#glow-filter)");
      (line as SVGElement).classList.add("glow-link");
    });
  }

  private applyCanvasGlow(canvas: HTMLCanvasElement) {
    try {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Store original composite operation
      const originalComposite = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = "lighter";
      ctx.shadowColor = this.settings.glowColor;
      ctx.shadowBlur = 20 * this.settings.glowIntensity;
      ctx.globalCompositeOperation = originalComposite;
    } catch (error) {
      // Canvas context manipulation may not always work
    }
  }

  private removeGlowEffects(view: any) {
    try {
      const canvas = view.renderer.canvas as HTMLCanvasElement;
      if (!canvas) return;

      const svgElements = canvas.parentElement?.querySelectorAll("svg");
      if (svgElements) {
        svgElements.forEach((svg) => {
          const filter = svg.querySelector("#glow-filter");
          if (filter) filter.remove();

          svg.querySelectorAll(".glow-node, .glow-link").forEach((el) => {
            el.removeAttribute("filter");
            (el as SVGElement).classList.remove("glow-node", "glow-link", "glow-animated");
          });
        });
      }
    } catch (error) {
      console.error("Error removing glow effects:", error);
    }
  }

  public updateGraphGlow() {
    const graphLeaves = this.app.workspace.getLeavesOfType("graph");
    graphLeaves.forEach((leaf) => {
      this.applyGlowEffects(leaf.view as any);
    });
  }
}

class GlowGraphSettingTab extends PluginSettingTab {
  plugin: GlowGraphPlugin;

  constructor(app: App, plugin: GlowGraphPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Glow Graph Settings" });

    new Setting(containerEl)
      .setName("Enable Glow Effect")
      .setDesc("Toggle the glow effect on/off")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enabled).onChange(async (value) => {
          this.plugin.settings.enabled = value;
          await this.plugin.saveSettings();
          this.plugin.updateGraphGlow();
        })
      );

    new Setting(containerEl)
      .setName("Glow Intensity")
      .setDesc("Adjust the brightness and spread of the glow (0.5 - 2)")
      .addSlider((slider) =>
        slider
          .setLimits(0.5, 2, 0.1)
          .setValue(this.plugin.settings.glowIntensity)
          .onChange(async (value) => {
            this.plugin.settings.glowIntensity = value;
            await this.plugin.saveSettings();
            this.plugin.updateGraphGlow();
          })
      );

    new Setting(containerEl)
      .setName("Node Glow Color")
      .setDesc("Choose the color for node glow")
      .addColorPicker((colorPicker) =>
        colorPicker.setValue(this.plugin.settings.glowColor).onChange(async (value) => {
          this.plugin.settings.glowColor = value;
          await this.plugin.saveSettings();
          this.plugin.updateGraphGlow();
        })
      );

    new Setting(containerEl)
      .setName("Link Glow Color")
      .setDesc("Choose the color for link glow")
      .addColorPicker((colorPicker) =>
        colorPicker.setValue(this.plugin.settings.linkGlowColor).onChange(async (value) => {
          this.plugin.settings.linkGlowColor = value;
          await this.plugin.saveSettings();
          this.plugin.updateGraphGlow();
        })
      );

    new Setting(containerEl)
      .setName("Enable Animation")
      .setDesc("Add pulsing animation to glowing nodes")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableAnimation).onChange(async (value) => {
          this.plugin.settings.enableAnimation = value;
          await this.plugin.saveSettings();
          this.plugin.updateGraphGlow();
        })
      );

    new Setting(containerEl)
      .setName("Animation Speed")
      .setDesc("Adjust animation speed in seconds (1 - 4)")
      .addSlider((slider) =>
        slider
          .setLimits(1, 4, 0.5)
          .setValue(this.plugin.settings.animationSpeed)
          .onChange(async (value) => {
            this.plugin.settings.animationSpeed = value;
            await this.plugin.saveSettings();
            // Update CSS animation speed
            const style = document.getElementById("glow-animation-speed");
            if (style) {
              style.textContent = `@keyframes glow-pulse { 0%, 100% { filter: drop-shadow(0 0 20px rgba(100, 150, 255, 0.6)) drop-shadow(0 0 40px rgba(100, 150, 255, 0.3)); } 50% { filter: drop-shadow(0 0 30px rgba(100, 150, 255, 0.9)) drop-shadow(0 0 60px rgba(100, 150, 255, 0.5)); } } .glow-animated { animation: glow-pulse ${value}s ease-in-out infinite; }`;
            }
          })
      );
  }
}
