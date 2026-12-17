// AWK-117: an optional one-line result for a Case Study, shown on the lead card on the Work page
// (e.g. "Sales up 45% in a category growing 6%."). Additive: existing entries stay valid with no result.
// Run with contentful-migration (see contentful/README.md).
module.exports = function addCaseStudyResult(migration) {
  const caseStudy = migration.editContentType('caseStudy')

  caseStudy.createField('result').name('Result').type('Symbol').required(false)

  caseStudy.changeFieldControl('result', 'builtin', 'singleLine', {
    helpText: 'One line on the outcome, shown on the Work page card when this is the lead Case Study.',
  })
}
