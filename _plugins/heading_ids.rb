# Heading addresses with single dashes only: "A  B" and "A & B" become #a-b, where
# kramdown would make it #a--b.
require "kramdown-parser-gfm"

module SingleDashIds
  def generate_gfm_header_id(text)
    super(text.gsub(Kramdown::Parser::GFM::NON_WORD_RE, "").gsub(/[ \t-]+/, " ").strip)
  end
end

Kramdown::Parser::GFM.prepend(SingleDashIds)
