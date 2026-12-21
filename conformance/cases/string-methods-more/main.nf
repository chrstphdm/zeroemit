workflow {
    println('A01'.take(2)); println('A01'.take(9)); println('A01'.take(0)); println('A01'.drop(1)); println('A01'.drop(9))
    println('A01'.takeRight(2)); println('A01'.dropRight(1))
    println('ab'.capitalize()); println('Ab'.uncapitalize()); println(''.capitalize())
    println('[' + 'a'.center(5, '*') + ']'); println('[' + 'a'.center(4) + ']'); println('[' + 'abc'.center(2) + ']')
    println('a'.padLeft(3, '0')); println('a'.padLeft(3)); println('abc'.padLeft(2, '0')); println('a'.padRight(3, '.')); println('a'.padRight(3) + '|')
    println('abc'.toList()); println('abc'.toList().size())
    println('abc'.charAt(1)); println('abc'.getAt(1)); println('abc'.getAt(-1))
    println('abca'.count('a')); println('a'.compareTo('b')); println('b'.compareTo('a')); println('a'.compareTo('a')); println('a'.equalsIgnoreCase('A'))
    'abc'.each { c -> println(c) }
    println('abc'.collect { c -> c.toUpperCase() })
    println('abc'.any { c -> c == 'b' })
    println('12'.isNumber()); println('1.5'.isNumber()); println('a'.isNumber()); println('-3'.isNumber()); println(''.isNumber())
    println(5.toString()); println(5.5.toString()); println(true.toString()); println('x'.toString()); println("${5}".toString())
    println([1, 2].sum(10)); println([[1], [2]].sum([])); println(['a', 'b'].sum('')); println([].sum(0)); println([1.5, 2].sum(1))
    println('%s-%03d'.formatted('a', 5))
    println(5.toString().padLeft(3, '0'))
    'a\nb'.eachLine { l -> println(l) }
    println('abc'.each { c -> c.toUpperCase() })
    println('a\nb'.eachLine { line -> line.toUpperCase() })
    println(''.eachLine { line -> line })
    println('a\r\n\nb\n'.eachLine { line, n -> "${n}:${line}" })
}
