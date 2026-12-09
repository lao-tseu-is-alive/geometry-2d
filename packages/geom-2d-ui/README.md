# @lao-tseu-is-alive/geom-2d-ui

A Lit web component for entering angles in degrees, radians, or gradians.

```sh
npm install @lao-tseu-is-alive/geom-2d-core @lao-tseu-is-alive/geom-2d-ui
```

Load the package from your JavaScript entry point to register the element.

```js
import "@lao-tseu-is-alive/geom-2d-ui";
```

```html
<geom-angle-input value="45" mode="degrees"></geom-angle-input>
```

Listen for `angle-change` to read `event.detail.value`, `event.detail.mode`, and `event.detail.angle`.

[Source, documentation, and examples](https://github.com/lao-tseu-is-alive/geometry-2d#readme)
