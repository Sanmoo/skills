// Static metrics Gate, cycles: zero dependency cycles between modules.
const { options } = require("./.dependency-cruiser.base.cjs");

module.exports = {
  forbidden: [
    {
      name: "no-circular",
      comment: "modules form no dependency cycle",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options,
};
