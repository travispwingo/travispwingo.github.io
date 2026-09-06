source "https://rubygems.org"

ruby "~> 3.4"

gem "jekyll", "~> 4.4.1"
gem "minima", "~> 2.5.2"

group :jekyll_plugins do
  gem "jekyll-feed", "~> 0.17"
end

# Windows and JRuby does not include zoneinfo files
platforms :windows, :jruby do
  gem "tzinfo", ">= 1", "< 3"
  gem "tzinfo-data"
end

# Performance-booster for watching directories on Windows
gem "wdm", "~> 0.1.1", platforms: :windows
