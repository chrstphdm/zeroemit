workflow {
    def oil = [A01: 42, A02: 3, B01: 12]
    def ids = oil.keySet().toList()
    println(ids)
    println(ids.collect { id -> id.toLowerCase() })
    println(ids.findAll { id -> oil[id] > 5 })
    println(ids.size() + ids.first().size())
    println(ids.join('-'))
    println(oil.values().toList())
    println(oil.containsKey('A02'))
    println(ids[-1])
}
