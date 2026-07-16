# Obsidian Glow Graph Plugin

Add stunning glowing effects to nodes and links in your Obsidian graph view, creating a beautiful spherical glow effect similar to neural networks or particle systems.

## Features

✨ **Dense Spherical Glow Effect** - Bloom-like glowing visualization on all nodes and links

🎨 **Customizable Colors** - Choose custom glow colors for nodes and links

💡 **Adjustable Intensity** - Control the brightness and spread of the glow effect

⚙️ **Toggle On/Off** - Easily enable or disable the effect with a ribbon button

🎬 **Optional Animation** - Add pulsing animations to enhance the visual effect

🏎️ **Performance Optimized** - Visual fidelity prioritized

## Installation

1. Clone this repository into your vault's `.obsidian/plugins/` directory:
   ```bash
   git clone https://github.com/gvdaumer-rgb/obsidian-glow-graph .obsidian/plugins/obsidian-glow-graph
   ```

2. Install dependencies:
   ```bash
   cd .obsidian/plugins/obsidian-glow-graph
   npm install
   ```

3. Build the plugin:
   ```bash
   npm run build
   ```

4. Enable the plugin in Obsidian: Settings → Community Plugins → Enable "Glow Graph"

## Usage

### Quick Toggle
- Click the 🔗 icon in the ribbon on the left sidebar to toggle the glow effect on/off

### Settings

Access settings via: Settings → Plugin Options → Glow Graph

**Available Settings:**

- **Enable Glow Effect** - Toggle the glow on/off globally
- **Glow Intensity** - Adjust brightness and spread (0.5 - 2.0)
- **Node Glow Color** - Customize the color of node glows
- **Link Glow Color** - Customize the color of link glows
- **Enable Animation** - Add a pulsing animation effect
- **Animation Speed** - Control the speed of the pulse animation (1 - 4 seconds)

## How It Works

The plugin:

1. Observes the Obsidian graph view for changes
2. Applies SVG filters for the glow effect on nodes (circles) and links (lines)
3. Uses CSS drop-shadow filters for smooth, performant glowing
4. Supports optional CSS animations for dynamic effects

## Development

To develop and test locally:

```bash
# Watch mode for live development
npm run dev

# Build for production
npm run build
```

## Troubleshooting

**Glow effect not showing?**
- Ensure the plugin is enabled in Community Plugins
- Try toggling the effect off and on using the ribbon button
- Restart Obsidian

**Performance issues?**
- Reduce the glow intensity
- Disable animations if needed
- Try on a smaller graph first

## License

MIT License

## Contributing

Feel free to submit issues and enhancement requests!
