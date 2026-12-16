# Run with bundle exec ruby scripts/_check_site.rb. The underscore keeps this out of Jekyll's output.
require "tmpdir"
require "json"
require "uri"
require "jekyll"
require "jekyll-feed"

ENV["JEKYLL_ENV"] = "production"
Dir.mktmpdir("traviswingo-site") do |destination|
  site = Jekyll::Site.new(Jekyll.configuration("destination" => destination, "quiet" => true))
  site.process
  homepage = File.read(File.join(destination, "index.html"))
  read_more = homepage.scan(/class="read-more" href="([^"]+)"/).flatten
  abort "Expected a Read more link for each post" unless read_more == site.posts.docs.reverse.map(&:url)
  projects = File.read(File.join(destination, "projects/index.html"))
  abort "Missing Mario link" unless projects.include?('href="/mario/"')
  abort "Missing Embervale link" unless projects.include?('href="/embervale/"')
  pages = %w[index.html projects/index.html resume/index.html hacker-news/index.html 404.html]
  terminal = JSON.parse(File.read(File.join(destination, "assets/terminal/index.json")))
  abort "Terminal posts out of sync" unless terminal.fetch("posts").map { |p| p["url"] } == read_more
  abort "Missing terminal page" unless %w[/projects/ /resume/ /hacker-news/].all? do |url|
    terminal.fetch("pages").any? { |p| p["url"] == url }
  end
  if (activity = site.data["hacker_news"])
    archive = File.read(File.join(destination, "hacker-news/index.html"))
    entries = activity.fetch("items")
    abort "Terminal archive out of sync" unless terminal["activity"] == entries
    abort "Incomplete Hacker News archive" unless archive.scan(/class="hn-item"/).size == entries.size
    abort "Missing latest Hacker News activity" unless homepage.include?("hn-#{entries.first.fetch('id')}")
  end
  site.posts.docs.each do |post|
    pages << post.url.delete_prefix("/")
  end

  pages.each do |path|
    html = File.read(File.join(destination, path))
    abort "Missing terminal switch on #{path}" unless html.include?('class="terminal-toggle"')
    abort "Expected one main heading in #{path}" unless html.scan(/<h1\b/).size == 1
    html.scan(/(?:src|href)="(\/(?!\/)[^"#?]*)/).flatten.uniq.each do |url|
      target = File.join(destination, url)
      target = File.join(target, "index.html") if File.directory?(target)
      abort "Broken link from #{path} to #{url}" unless File.file?(target)
    end
  end
  puts "Checked #{pages.size} pages, including #{site.posts.docs.size} posts, and their root-relative links."
end

# A clean deployment can have no local archive when the refresh fails.
Dir.mktmpdir("traviswingo-subpath") do |destination|
  Jekyll::Site.new(Jekyll.configuration(
    "destination" => destination, "quiet" => true, "baseurl" => "/subdir",
    "data_dir" => "_empty_data_for_test"
  )).process
  archive = File.read(File.join(destination, "hacker-news/index.html"))
  abort "Missing Hacker News fallback" unless archive.include?("news.ycombinator.com/submitted?id=")
  terminal = JSON.parse(File.read(File.join(destination, "assets/terminal/index.json")))
  abort "Expected empty archive" unless terminal["activity"].nil?
  game = File.read(File.join(destination, "mario/index.html"))
  link = game[/href="([^"]+)"[^>]*>← Projects/, 1]
  abort "Game link lost the base URL" unless link && URI.join("https://example.org/subdir/mario/", link).path == "/subdir/projects/"
  realm = File.read(File.join(destination, "embervale/index.html"))
  abort "Embervale link lost the base URL" unless realm.include?('href="../projects/"') &&
    File.read(File.join(destination, "projects/index.html")).include?('href="/subdir/embervale/"')
  puts "Checked the no-archive fallback and game navigation under /subdir."
end
