# Runs the Node scripts that finish the site after every build, so that `jekyll
# serve` shows the same as the deployed site. Skipped without node_modules, as in
# the deploy workflow, which installs them after the Jekyll build and then runs
# the scripts itself.
# High priority, so that they are done before `--livereload` refreshes the browser.
Jekyll::Hooks.register :site, :post_write, :priority => :high do |site|
  next unless Dir.exist?(site.in_source_dir("node_modules", "shiki"))

  %w(highlighting.mjs minify.mjs).each do |name|
    next if system("node", site.in_source_dir("scripts", name), site.dest)

    Jekyll.logger.error "Post-build:", "scripts/#{name} failed, see above"
  end
end
