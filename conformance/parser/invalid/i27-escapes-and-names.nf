workflow {
    def pattern = 'A\d+'
    def _ = 1
    def label = "tile\q"
    println(pattern + label)
    channel.of(1).map { it + 1 }.view { it }
}
