from app.domain.template import render_template


def test_fills_placeholders_and_blanks_unknown_ones():
    assert render_template("Hi {{ customerName }}, {{nope}}!", {"customerName": "Ali"}) == "Hi Ali, !"


def test_values_are_never_evaluated():
    assert render_template("{{a}}", {"a": "{{b}}", "b": "x"}) == "{{b}}"
