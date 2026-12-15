# Run before Jekyll to refresh the public Hacker News archive.
require "cgi"
require "fileutils"
require "json"
require "net/http"
require "time"

module HackerNews
  USER = "traviswingo"
  OUTPUT = File.expand_path("../_data/hacker_news.json", __dir__)
  module_function

  def search(params)
    uri = URI("https://hn.algolia.com/api/v1/search_by_date")
    uri.query = URI.encode_www_form(params)
    attempts ||= 0
    response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 30) do |client|
      client.get(uri.request_uri, "User-Agent" => "traviswingo.com (HN archive)")
    end
    response.value
    JSON.parse(response.body)
  rescue Net::HTTPClientException, Net::HTTPFatalError, SocketError, Timeout::Error, EOFError, Errno::ECONNRESET
    raise if (attempts += 1) >= 3
    sleep 2**attempts
    retry
  end

  def fetch_items
    # Algolia caps the number of hits per query. Shift the time window instead
    # of assuming the first 1,000 items cover the entire account.
    params = {tags: "author_#{USER},(story,comment)", hitsPerPage: 500}
    items = []
    before = nil
    loop do
      result = search(params)
      hits = result.fetch("hits")
      items.concat(hits)
      break if hits.size >= result.fetch("nbHits")
      raise "Incomplete Hacker News response" if hits.empty?
      oldest = hits.map { |hit| hit.fetch("created_at_i") }.min
      raise "Hacker News pagination stalled" if before && oldest >= before
      # Include items in the same second as the last hit. Deduplicate by ID below.
      before = oldest
      params[:numericFilters] = "created_at_i<=#{oldest}"
    end
    items
  end

  def text(html)
    CGI.unescapeHTML(html.to_s.gsub(%r{<p>|<br\s*/?>|<pre>}i, "\n\n").gsub(/<[^>]*>/, "")).strip
  end

  def item(hit)
    return unless hit["author"] == USER
    return if hit["deleted"] || hit["dead"]
    tags = hit.fetch("_tags")
    comment = tags.include?("comment")
    return unless comment || tags.include?("story")
    body = text(comment ? hit["comment_text"] : hit["story_text"])
    title = (comment ? hit["story_title"] : hit["title"]).to_s.strip
    return if ["", "[deleted]", "[dead]", "[flagged]"].include?(comment ? body : title)

    id = Integer(hit.fetch("objectID"))
    url = hit["url"] if !comment && hit["url"].to_s.match?(%r{\Ahttps?://}i)
    {
      "id" => id, "kind" => comment ? "comment" : "submission",
      "date" => Time.at(hit.fetch("created_at_i")).utc.iso8601,
      "title" => title.empty? ? "Hacker News discussion" : title,
      "thread" => comment ? Integer(hit["story_id"] || hit["parent_id"] || id) : id,
      "text" => body, "url" => url
    }.compact
  end

  def sync
    items = fetch_items.filter_map { |hit| item(hit) }.uniq { |entry| entry["id"] }
    raise "No public activity found for #{USER}" if items.empty?
    items.sort_by! { |entry| [entry["date"], entry["id"]] }.reverse!
    FileUtils.mkdir_p(File.dirname(OUTPUT))
    File.write(OUTPUT + ".tmp", JSON.generate("user" => USER, "items" => items))
    File.rename(OUTPUT + ".tmp", OUTPUT)
    puts "#{USER}: #{items.group_by { |entry| entry['kind'] }.transform_values(&:length)}"
  end
end

HackerNews.sync if __FILE__ == $PROGRAM_NAME
